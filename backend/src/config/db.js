import mongoose from 'mongoose';

export default async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  console.info('MongoDB connected successfully');
}
