/** Contorno de una comuna, en la grilla de su región. */
export interface CommuneShape {
  /** Código INE. */
  code: number;
  /** Nombre en minúsculas y sin tildes. */
  slug: string;
  name: string;
  province: string;
  /** Trazo SVG, comandos relativos. */
  d: string;
  /** Punto dentro de la comuna para su nombre. */
  label: [number, number];
  /** Ancho y alto: deciden si el nombre cabe. */
  size: [number, number];
}

export interface RegionMap {
  slug: string;
  name: string;
  width: number;
  height: number;
  /** x, y, ancho y alto de la zona urbana con que abre el mapa. */
  urban: [number, number, number, number];
  communes: CommuneShape[];
}
