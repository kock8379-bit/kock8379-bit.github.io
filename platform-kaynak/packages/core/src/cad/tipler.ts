/** DWG ve DXF okuyucularının ortak çıktısı. Ölçüler çizim birimindedir, açılar radyan. */
export type Nokta = [x: number, y: number];
/** Üçüncü değer bulge: bu noktadan sonrakine giden yayın tan(açı/4) değeri. */
export type Kose = [x: number, y: number, bulge: number];

export type HamNesne =
  | { t: "yol"; katman: string; koseler: Kose[]; kapali: boolean }
  | { t: "tarama"; katman: string; sinirlar: Kose[][] }
  | { t: "yazi"; katman: string; x: number; y: number; metin: string; boy: number }
  | {
      t: "blok"; katman: string; ad: string; x: number; y: number; sx: number; sy: number; aci: number;
      kolon: number; satir: number; dx: number; dy: number;
    };

export interface Katman { ad: string; kapali: boolean }

export interface CadCizim {
  /** INSUNITS: 1 inç, 2 fit, 4 mm, 5 cm, 6 m; 0 belirtilmemiş. */
  birimKodu: number;
  katmanlar: Katman[];
  nesneler: HamNesne[];
  bloklar: Record<string, { taban: Nokta; nesneler: HamNesne[] }>;
  /** Okunup ölçülemeyen nesne türleri ve sayıları. */
  atlanan: Record<string, number>;
}

/** Blokları açılmış, ölçülmüş nesne. Ölçüler hâlâ çizim birimindedir. */
export interface Nesne {
  id: number;
  katman: string;
  tur: "yol" | "tarama" | "yazi" | "blok";
  noktalar: Nokta[];
  /** Taramada birden çok sınır olabilir. */
  halkalar?: Nokta[][];
  kapali: boolean;
  uzunluk: number;
  alan: number;
  kutu: [x0: number, y0: number, x1: number, y1: number];
  metin?: string;
  boy?: number;
  blokAd?: string;
  konum?: Nokta;
  /** Bir bloğun içinden geldiyse o bloğun adı. */
  blokIci?: string;
  yayR?: number;
}
