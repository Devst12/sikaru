import "server-only";
import { MongoClient } from "mongodb";
import { requireMongoUri } from "@/server/env";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

export async function getMongoClient(): Promise<MongoClient> {
  const uri = requireMongoUri();

  const pending = globalForMongo.mongoClientPromise ??= new MongoClient(uri, {
    connectTimeoutMS: 3_000,
    serverSelectionTimeoutMS: 3_000,
  }).connect();

  try {
    return await pending;
  } catch (error) {
    if (globalForMongo.mongoClientPromise === pending) {
      delete globalForMongo.mongoClientPromise;
    }
    throw error;
  }
}
