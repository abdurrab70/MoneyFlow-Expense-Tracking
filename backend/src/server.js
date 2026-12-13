import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../.env', import.meta.url) });

const { validateEnvironment } = await import('./config/env.js');
validateEnvironment();
app.get("/", (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  res.status(200).json({
    success: true,
    app: "MoneyFlow Expense Tracking API",
    server: "Server is running smoothly 🚀",
    database: isDbConnected
      ? "MongoDB Connected ✅"
      : "MongoDB Disconnected ❌",
    message: "Happy Coding! 💻",
    timestamp: new Date().toISOString(),
  });
});
const [{ default: app }, { default: connectDB }] = await Promise.all([
  import('./app.js'),
  import('./config/db.js'),
]);

const PORT = Number(process.env.PORT) || 5000;
await connectDB();

const server = app.listen(PORT, () => {
  console.info(`MoneyFlow API listening on port ${PORT}`);
});

function shutdown(signal) {
  console.info(`${signal} received. Closing HTTP server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
