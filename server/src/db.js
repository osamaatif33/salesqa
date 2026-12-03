import mongoose from 'mongoose';

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri('salesqa');
    console.log('[db] using in-memory MongoDB (demo mode, data resets on restart)');
  }
  await mongoose.connect(uri);
  console.log('[db] connected');
}
