import { readFileSync } from 'node:fs';
import { STAFF_ROLES, ROLE_LABELS, isAllowed } from '@/modules/auth';
import { CHAPTERS, GLOSSARY, GUIDES, ROLE_TABLE } from '@/modules/manual';
import type { Figure, Guide } from '@/modules/manual';
import { OUTPUT } from './paths';
import type { Shot } from './paths';

/*
 * HTML del manual. Cada `.block` es una pieza que no se parte; el reparto en
 * hojas A4, los números de página y el índice los pone `paginate()` ya en el
 * navegador, donde se sabe cuánto ocupa cada una.
 */

const EDITION = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

/** Milímetros: ancho útil de la hoja y tamaño máximo de una captura. */
const TEXT_WIDTH = 170;
const WIDE = { width: TEXT_WIDTH, height: 150 };
const NARROW = { width: 74, height: 128 };
/** Las capturas del panel lateral van al lado de los pasos. */
const NARROW_PX = 600;

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** «Botón» en negrita. */
const rich = (text: string) =>
  escape(text).replace(/«([^»]+)»/g, '<b>«$1»</b>');

const pageRef = (id: string) => `<span data-ref="${id}"></span>`;

function figureHtml(figure: Figure, shot: Shot, height = WIDE.height): string {
  const narrow = shot.width < NARROW_PX;
  const max = narrow ? NARROW : { ...WIDE, height };
  const scale = Math.min(max.width / shot.width, max.height / shot.height);
  // `--k` la encoge paginate() para que la guía quepa en su hoja.
  const mm = (px: number) => `calc(var(--k, 1) * ${(px * scale).toFixed(2)}mm)`;
  const marks = shot.marks
    .map((m) => {
      const [x, y] = [m.x - 3, m.y - 3];
      const [width, height] = [m.width + 6, m.height + 6];
      // El número va en la esquina derecha, lejos del nombre de la casilla;
      // si el recuadro es muy pequeño, al lado para no taparlo.
      const beside = width * scale < 13;
      // Una casilla de marcar tiene su texto a la derecha.
      const check = m.width < 30;
      const top = beside ? y + height / 2 : y;
      return (
        `<i class="box" style="left:${mm(x)};top:${mm(y)};width:${mm(width)};height:${mm(height)}"></i>` +
        `<i class="dot ${beside ? (check ? 'before' : 'out') : ''}" style="left:${mm(check ? x : x + width)};top:${mm(top)}">${m.n}</i>`
      );
    })
    .join('');
  return `<figure class="${narrow ? 'narrow' : ''}" style="width:${mm(shot.width)}">
    <div class="shot" style="width:${mm(shot.width)};height:${mm(shot.height)}">
      <img src="data:image/jpeg;base64,${readFileSync(`${OUTPUT}/${shot.name}.jpg`).toString('base64')}" alt="${escape(figure.caption)}">${marks}
    </div>
    <figcaption>${rich(figure.caption)}</figcaption>
  </figure>`;
}

const stepHtml = (step: string, i: number) =>
  `<div class="step"><i class="num">${i + 1}</i><p>${rich(step)}</p></div>`;

function guideHtml(guide: Guide, number: string, shots: Map<string, Shot>) {
  const figures = (guide.figures ?? []).map((figure) => {
    const shot = shots.get(figure.shot);
    if (!shot) throw new Error(`Falta la captura ${figure.shot}`);
    return { figure, shot, narrow: shot.width < NARROW_PX };
  });
  const beside = figures.length === 1 && figures[0]!.narrow ? figures[0] : null;
  const row = figures.length > 1 && figures.every((f) => f.narrow);
  const blocks: string[] = [
    `<header id="${guide.id}" data-guide="${guide.id}">
      <h3><span>${number}</span>${escape(guide.title)}</h3>
      <p class="summary">${rich(guide.summary)}</p>
      <p class="place"><b>Dónde:</b> ${escape(guide.place)}</p>
    </header>`,
  ];
  const at = (after: number) =>
    beside || row
      ? []
      : figures
          .filter((f) => f.figure.after === after)
          .map((f) =>
            figureHtml(f.figure, f.shot, figures.length > 1 ? 95 : undefined),
          );
  blocks.push(...at(0));
  if (beside)
    blocks.push(
      `<div class="beside"><div>${guide.steps.map(stepHtml).join('')}</div>${figureHtml(beside.figure, beside.shot)}</div>`,
    );
  else
    guide.steps.forEach((step, i) =>
      blocks.push(stepHtml(step, i), ...at(i + 1)),
    );
  if (row)
    blocks.push(
      `<div class="row">${figures.map((f) => figureHtml(f.figure, f.shot)).join('')}</div>`,
    );
  if (guide.next?.length)
    blocks.push(
      `<div class="next"><h4>Y después, en este orden</h4><ol>${guide.next
        .map((id) => {
          const next = GUIDES.find((g) => g.id === id)!;
          return `<li><a href="#${id}">${escape(next.title)}</a>, página ${pageRef(id)}</li>`;
        })
        .join('')}</ol></div>`,
    );
  if (guide.tips?.length)
    blocks.push(
      `<div class="tips"><h4>Conviene saber</h4>${guide.tips.map((t) => `<p>${rich(t)}</p>`).join('')}</div>`,
    );
  if (guide.problems?.length)
    blocks.push(
      `<div class="problems"><h4>Si sale un aviso</h4><dl>${guide.problems
        .map(
          (p) => `<dt>«${escape(p.message)}»</dt><dd>${rich(p.solution)}</dd>`,
        )
        .join('')}</dl></div>`,
    );
  return `<section class="guide">${blocks
    .map((b, i) => {
      const kind = [
        i === 0 && 'first',
        i === blocks.length - 1 && 'last',
        b.startsWith('<figure') && 'fig',
      ].filter(Boolean);
      return `<div class="block ${kind.join(' ')}">${b}</div>`;
    })
    .join('')}</section>`;
}

function roleTable(): string {
  const roles = [...STAFF_ROLES].reverse();
  return `<table><thead><tr><th>Qué se puede hacer</th>${roles
    .map((r) => `<th class="c">${escape(ROLE_LABELS[r])}</th>`)
    .join('')}</tr></thead><tbody>${ROLE_TABLE.map(
    ({ what, permission }) =>
      `<tr><td>${escape(what)}</td>${roles
        .map(
          (role) =>
            `<td class="c">${isAllowed({ role, aal: 'aal2' }, permission) ? 'Sí' : '—'}</td>`,
        )
        .join('')}</tr>`,
  ).join('')}</tbody></table>`;
}

export function manualHtml(
  shots: readonly Shot[],
  fonts: { css: string; display: string; sans: string },
): string {
  const byName = new Map(shots.map((s) => [s.name, s]));
  const logo = readFileSync('public/brand/logo.svg', 'utf8').replace(
    /<\?xml[^>]*>/,
    '',
  );
  const chapters = CHAPTERS.map(
    (
      chapter,
      c,
    ) => `<section class="chapter" data-title="${escape(chapter.title)}">
      <div class="block opener" id="cap-${chapter.id}">
        <p class="eyebrow">Capítulo ${c + 1}</p>
        <h2>${escape(chapter.title)}</h2>
        <p class="intro">${escape(chapter.intro)}</p>
      </div>
      ${chapter.guides.map((g, i) => guideHtml(g, `${c + 1}.${i + 1}`, byName)).join('')}
    </section>`,
  ).join('');
  const toc = CHAPTERS.map(
    (chapter, c) => `<div class="block toc">
      <p class="toc-chapter"><a href="#cap-${chapter.id}">${c + 1}. ${escape(chapter.title)}</a>${pageRef(`cap-${chapter.id}`)}</p>
      ${chapter.guides
        .map(
          (g) =>
            `<p class="toc-guide"><a href="#${g.id}">${escape(g.title)}</a>${pageRef(g.id)}</p>`,
        )
        .join('')}
    </div>`,
  ).join('');

  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Manual del panel · L’Atelier du Désert</title>
<style>${fonts.css}</style><style>
@page { size: A4; margin: 0 }
:root { --ink:#151311; --paper:#fbf7ee; --sand:#f1e8d8; --line:#d3c5ad; --gold:#6f5229; --mark:#a8321c; --muted:#5d5449 }
* { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font: 400 10.4pt/1.5 ${fonts.sans}, sans-serif; color: var(--ink); background: #fff }
a { color: inherit; text-decoration: none }
b { font-weight: 700 }
#source { width: ${TEXT_WIDTH}mm }
.page { position: relative; width: 210mm; height: 297mm; padding: 20mm 20mm 0; overflow: hidden; break-after: page; background: #fff }
.page:last-child { break-after: auto }
.foot { position: absolute; left: 20mm; right: 20mm; bottom: 10mm; display: flex; justify-content: space-between; border-top: .3mm solid var(--line); padding-top: 2.5mm; font-size: 8pt; color: var(--muted) }
.foot b { font-size: 9.5pt; color: var(--ink) }
.block { display: flow-root }
h2, h3 { font-family: ${fonts.display}, serif; font-weight: 500; line-height: 1.12; text-wrap: balance }
.opener { background: var(--sand); padding: 13mm 12mm 12mm; margin-bottom: 9mm }
.eyebrow { font-size: 9pt; color: var(--gold); font-weight: 700; margin-bottom: 2mm }
.opener h2 { font-size: 32pt }
.intro { margin-top: 5mm; max-width: 130mm; font-size: 11pt }
.first { padding-top: 1mm }
.last { padding-bottom: 12mm }
.flat h2 { font-size: 26pt; margin-bottom: 6mm }
h3 { font-size: 20pt; display: flex; gap: 4mm }
h3 span { color: var(--gold); min-width: 12mm }
.summary { margin-top: 2.5mm; max-width: 150mm }
.place { margin: 2.5mm 0 5mm; color: var(--muted); font-size: 9.4pt }
.step { display: flex; gap: 4mm; margin-bottom: 2.6mm }
.num, .dot { font-style: normal; font-weight: 700; border-radius: 50%; background: var(--mark); color: #fff; display: flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums }
.num { flex: none; width: 5.6mm; height: 5.6mm; font-size: 8.6pt; margin-top: .1mm }
.step p { max-width: 150mm }
figure { margin: 3mm 0 6mm }
.shot { position: relative; outline: .3mm solid var(--line) }
.shot img { width: 100%; height: 100%; display: block }
.dot { position: absolute; width: 4.8mm; height: 4.8mm; font-size: 7.6pt; transform: translate(-60%, -50%); box-shadow: 0 0 0 .4mm #fff }
.dot.out { transform: translate(12%, -50%) }
.dot.before { transform: translate(-112%, -50%) }
.box { position: absolute; border: .45mm solid var(--mark); border-radius: .6mm }
figcaption { margin-top: 2mm; font-size: 8.8pt; color: var(--muted) }
.beside { display: flex; gap: 8mm; justify-content: space-between }
.beside > div:first-child { flex: 1 }
.beside figure { flex: none; margin-top: 0 }
.row { display: flex; gap: 12mm }
h4 { font-size: 10.4pt; font-weight: 700; margin-bottom: 1.5mm }
.tips, .next { background: var(--sand); padding: 4.5mm 6mm; margin: 3mm 0 }
.tips p + p { margin-top: 1.8mm }
.next ol { padding-left: 5mm }
.next li { padding-left: 1mm }
.problems { border: .3mm solid var(--line); padding: 4.5mm 6mm; margin: 3mm 0 }
.problems dt { font-weight: 700; margin-top: 2mm }
.problems dt:first-child { margin-top: 0 }
.toc { margin-bottom: 3mm }
.toc p { display: flex; justify-content: space-between; gap: 6mm; font-variant-numeric: tabular-nums }
.toc-chapter { font-weight: 700; border-bottom: .3mm solid var(--line); padding-bottom: .8mm; margin-bottom: .8mm }
.toc-guide { font-size: 9.4pt; line-height: 1.55; padding-left: 5mm }
.flat p + p { margin-top: 3mm }
.toc p + p { margin-top: 0 }
.legend { display: flex; flex-direction: column; gap: 4mm; margin-top: 6mm }
.legend > div { display: flex; gap: 5mm; align-items: flex-start }
.legend .key { flex: none; width: 26mm; display: flex; justify-content: center }
.legend p { flex: 1 }
table { width: 100%; border-collapse: collapse; font-size: 9.6pt }
th, td { text-align: left; padding: 2mm 2mm 2mm 0; border-bottom: .3mm solid var(--line); vertical-align: top }
th { font-weight: 700 } .c { text-align: center; width: 30mm }
.entry { display: grid; grid-template-columns: 62mm 1fr; gap: 6mm; border-bottom: .3mm solid var(--line); padding: 2.4mm 0; font-size: 9.8pt }
.entry b { font-weight: 700 }
.cover { padding: 0; background: var(--ink); color: #f6efe2 }
.cover .in { position: absolute; inset: 24mm 22mm; display: flex; flex-direction: column; justify-content: space-between }
.cover svg { width: 74mm; height: auto; fill: currentColor; color: #f6efe2 }
.cover h1 { font: 400 62pt/0.98 ${fonts.display}, serif }
.cover .sub { margin-top: 8mm; font-size: 14pt; max-width: 120mm; line-height: 1.45; color: #d9ccb4 }
.cover .note { font-size: 9.6pt; color: #b9ab93; max-width: 120mm }
</style></head><body>
<div id="cover"><div class="in">
  ${logo}
  <div><h1>Manual<br>del panel</h1><p class="sub">Cómo llevar la tienda y la web paso a paso: perfumes, precios, ventas, pedidos y clientes.</p></div>
  <p class="note">Edición de ${EDITION.format(new Date())}. Los precios, existencias, clientes y pedidos de las imágenes son de ejemplo.</p>
</div></div>
<div id="source">
  <section class="flat" data-title="Cómo usar este manual">
    <div class="block"><h2>Cómo usar este manual</h2>
      <p>No hace falta leerlo entero. Busca en el índice lo que quieres hacer y sigue los pasos en orden, con el panel abierto delante.</p>
      <p>Si tienes prisa, pregunta al ayudante del panel: conoce este manual y te lleva a la pantalla que toca. Pulsa <b>«Pedir ayuda»</b>, arriba a la derecha, y escribe lo que necesitas. Está explicado en la página ${pageRef('pedir-ayuda')}.</p>
      <div class="legend">
        <div><span class="key"><i class="num">1</i></span><p>El número de cada paso. El mismo número, sobre la imagen, señala dónde se hace.</p></div>
        <div><span class="key"><b>«Guardar»</b></span><p>Lo que va entre comillas y en negrita es el texto exacto de un botón o de una casilla del panel.</p></div>
        <div><span class="key">Tienda → Web</span><p>La flecha es el camino: primero se pulsa lo de la izquierda y después lo de la derecha.</p></div>
      </div></div>
    <div class="block" style="padding-top:12mm"><h2>Tres cosas que dan tranquilidad</h2>
      <p><b>Nada sale en la tienda sin querer.</b> Un perfume nuevo es un borrador hasta que lo publicas, y un precio no cambia hasta que lo revisas y lo aplicas.</p>
      <p><b>Casi todo se puede corregir.</b> Un perfume retirado se vuelve a publicar, un precio se cambia otra vez y un error de unidades se arregla con un recuento.</p>
      <p><b>Lo que no tiene vuelta atrás, avisa.</b> Antes de borrar algo o de devolver dinero, el panel pide que lo confirmes. Si dudas, cancela y pregunta.</p></div>
  </section>
  <section class="flat" data-title="Índice"><div class="block"><h2>Índice</h2></div>${toc}</section>
  ${chapters}
  <section class="flat" data-title="Quién puede hacer qué" id="roles"><div class="block"><h2>Quién puede hacer qué</h2><p>Cada cuenta tiene un rol. Si no ves una sección en tu menú, tu rol no la incluye.</p></div><div class="block" style="padding-top:5mm">${roleTable()}</div></section>
  <section class="flat follow" data-title="Palabras del panel"><div class="block" style="padding-top:14mm"><h2>Palabras del panel</h2></div>${GLOSSARY.map(
    (g) =>
      `<div class="block"><div class="entry" style="grid-template-columns:34mm 1fr"><b>${escape(g.term)}</b><span>${escape(g.meaning)}</span></div></div>`,
  ).join('')}</section>
</div></body></html>`;
}

/**
 * En el navegador: reparte los bloques en hojas. Una guía que cabe entera no
 * se parte; empieza hoja si no cabe en lo que queda. Devuelve la página de
 * cada guía.
 */
export function paginate(): Record<string, number> {
  const mm = document.querySelector('#source')!.clientWidth / 170;
  const LIMIT = 254 * mm;
  /** Lo que ocupa el aire tras una guía, que puede salirse de la hoja. */
  const AIR = 12 * mm;
  /** Una captura no se encoge por debajo de esto. */
  const MIN_FIGURE = 88 * mm;
  const pages: HTMLElement[] = [];
  let body: HTMLElement | null = null;
  let used = 0;
  const where: Record<string, number> = {};

  const cover = document.querySelector<HTMLElement>('#cover')!;
  cover.className = 'page cover';
  pages.push(cover);

  // Medir antes de mover nada.
  const height = new Map<Element, number>();
  for (const block of document.querySelectorAll('.block')) {
    const style = getComputedStyle(block);
    height.set(
      block,
      block.getBoundingClientRect().height +
        parseFloat(style.marginBottom) +
        parseFloat(style.marginTop),
    );
  }
  const size = (blocks: Element[]) =>
    blocks.reduce((sum, b) => sum + height.get(b)!, 0);

  function newPage(title: string, classes: string) {
    const page = document.createElement('div');
    page.className = 'page';
    body = document.createElement('div');
    body.className = classes;
    page.append(body);
    const foot = document.createElement('div');
    foot.className = 'foot';
    foot.innerHTML = `<span></span><b>${pages.length + 1}</b>`;
    foot.firstElementChild!.textContent = title;
    page.append(foot);
    pages.push(page);
    used = 0;
  }
  function place(block: Element, title: string, classes: string) {
    const h = height.get(block)!;
    const air = block.classList.contains('last') ? AIR : 0;
    if (!body || used + h - air > LIMIT) newPage(title, classes);
    if (h - air > LIMIT)
      throw new Error(`No cabe en una hoja: ${block.textContent}`);
    body!.append(block);
    used += h;
    for (const el of [block, ...block.querySelectorAll('[id]')])
      if (el.id) where[el.id] = pages.length;
  }

  const source = document.querySelector('#source')!;
  for (const section of [...source.children]) {
    const title = section.getAttribute('data-title') ?? '';
    const flat = section.classList.contains('flat');
    if (!section.classList.contains('follow'))
      newPage(title, flat ? 'flat' : '');
    else if (used + size([...section.children]) > LIMIT) newPage(title, 'flat');
    for (const child of [...section.children]) {
      if (child.classList.contains('block')) {
        place(child, title, flat ? 'flat' : '');
        continue;
      }
      // Una guía: si cabe entera, no se parte; para que quepa, su captura
      // se encoge hasta un límite.
      const blocks = [...child.children];
      const figures = blocks.filter((b) => b.classList.contains('fig'));
      const fits = (room: number): boolean => {
        const over = size(blocks) - AIR - room;
        if (over <= 0) return true;
        if (figures.length !== 1) return false;
        const figure = figures[0]!;
        const shot = figure.querySelector('.shot')!.clientHeight;
        if (shot - over < Math.min(MIN_FIGURE, shot)) return false;
        const k = (shot - over - mm) / shot;
        (figure as HTMLElement).style.setProperty('--k', String(k));
        height.set(figure, height.get(figure)! - over - mm);
        return true;
      };
      const whole = used > 0 && fits(LIMIT - used);
      if (!whole && used > 0 && (fits(LIMIT) || used > LIMIT * 0.55))
        newPage(title, '');
      // Si aun así se parte, la captura que no cabe pasa a la hoja siguiente
      // y los pasos siguen sin dejar un hueco.
      const waiting: Element[] = [];
      for (const block of blocks) {
        const room = LIMIT - used;
        if (
          block.classList.contains('fig') &&
          height.get(block)! > room &&
          used > 0
        ) {
          waiting.push(block);
          continue;
        }
        if (waiting.length && !block.querySelector('.step')) {
          for (const figure of waiting.splice(0)) place(figure, title, '');
        }
        place(block, title, '');
      }
      for (const figure of waiting) place(figure, title, '');
    }
  }
  source.remove();
  document.body.append(...pages);
  for (const ref of document.querySelectorAll<HTMLElement>('[data-ref]'))
    ref.textContent = String(where[ref.dataset.ref!] ?? '¿?');
  return where;
}
