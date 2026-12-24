export interface BookDetails {
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
}

export interface Book extends BookDetails {
  id: string;
}
