require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectdb = require('./src/config/connectdb');
const apiRouter = require('./src/router');
const errorHandler = require('./src/middlewares/errorHandler');

const uploadsRoot = path.join(process.cwd(), 'uploads');
for (const dir of ['products', 'categories']) {
  fs.mkdirSync(path.join(uploadsRoot, dir), { recursive: true });
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cors({
  origin: '*',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/api/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/api', apiRouter);
app.use(errorHandler);

connectdb();
app.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});
