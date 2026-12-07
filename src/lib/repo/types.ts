import type { Category, City, LaganDate, SearchFilters, SearchResult, Vendor, VendorCard, VendorDetail } from "../types";

export interface Repo {
  listCategories(): Promise<Category[]>;
  listCities(): Promise<City[]>;
  listLaganDates(): Promise<LaganDate[]>;
  listVendorSlugs(): Promise<string[]>;
  getVendor(slug: string): Promise<VendorDetail | null>;
  searchVendors(filters: SearchFilters): Promise<SearchResult>;
  similarVendors(vendor: Vendor, limit?: number): Promise<VendorCard[]>;
}
