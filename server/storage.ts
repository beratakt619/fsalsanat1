// This project uses Firebase Firestore for data persistence
// The storage interface is not needed for this implementation
// All data operations are handled directly through Firestore in routes.ts

export interface IStorage {
  // Placeholder - Firebase Firestore is used directly in routes
}

export class MemStorage implements IStorage {
  // Placeholder - not used in this implementation
}

export const storage = new MemStorage();
