export type Document = {
  id: string;
  filename: string;
  storedName: string;
  mimetype: string;
  size: number;
  uploadedAt: string;
};

export type Registration = {
  id: string;
  refCode: string;
  passwordHash: string;
  name: string;
  email: string;
  phone: string;
  organization?: string;
  notes?: string;
  documents: Document[];
  createdAt: string;
  updatedAt: string;
};

export type DbShape = {
  registrations: Registration[];
};
