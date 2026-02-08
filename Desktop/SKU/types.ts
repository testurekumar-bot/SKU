export interface ArticleConfig {
  id: string;
  articleNo: number; // e.g., 1 for GT001
  productName: string; // e.g., "Classic Fit Blazer"
  category: string;
  fabricName: string;
  fabricCode: string; // e.g., 'CT' for Cotton
  colors: string[]; // e.g., ['BLK', 'NVY']
  sizes: string[]; // e.g., ['34', '36'...] - Editable per article
  sellerName: string;
  sellerCode: string;
  costPrice: string;
  sellingPrice: string;
  active: boolean;
}

export interface GeneratedSkuRow {
  productCode: string; // e.g. A0001
  articleNo: string;
  productName: string;
  category: string;
  fabric: string;
  color: string;
  size: string;
  sku: string;
  barcode: string;
  barcodeDesign: string; // The value wrapped in * for Code 39 fonts
  sellerName: string;
  sellerCode: string;
  costPrice: string;
  sellingPrice: string;
}

export const DEFAULT_SIZES = ["34", "36", "38", "40", "42", "44", "46", "48", "50"];

export const DEFAULT_COLORS = ["BLK", "NVY", "CHR", "GRY", "BGE"];