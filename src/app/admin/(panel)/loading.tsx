import { PanelSkeleton } from '@/modules/admin/ui/PanelSkeletons';

/**
 * El único `loading.tsx` del panel, a propósito. Uno dentro de una sección
 * rompe los enlaces a un apartado (`/admin/catalogo/…#imagenes`): Next da el
 * salto por hecho en cuanto pinta el esqueleto, donde el apartado aún no
 * existe, y la ficha se queda arriba (DECISIONS §213).
 */
export default function PanelLoading() {
  return <PanelSkeleton />;
}
