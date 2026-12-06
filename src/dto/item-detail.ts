export type ItemDetail = {
  uuid: string;
  canEdit: boolean;
  description: string;
  year: number;
  location: string | null;
  locationHistory: { location: string; startedAt: string | null; endedAt: string | null }[];
  authors: string[];
  genres: string[];
  publishers: string[];
  isbn: string | null;
  coverUrl: string | null;
  subtitle: string | null;
  synopsis: string | null;
  language: string | null;
  pageCount: number | null;
  googleBooksVolumeId: string | null;
};
