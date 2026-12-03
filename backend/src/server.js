import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { User } from './models/index.js';
import { runSeed } from './seed.js';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import admissionRoutes from './routes/admissionRoutes.js';
import bedRoutes from './routes/bedRoutes.js';
import medicalRecordRoutes from './routes/medicalRecordRoutes.js';
import qrRoutes from './routes/qrRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import pharmacyRoutes from './routes/pharmacyRoutes.js';
import billingRoutes from './routes/billingRoutes.js';
import labRoutes from './routes/labRoutes.js';
import officeRoutes from './routes/officeRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({
  crossOriginResourcePolicy: false,
}));
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/beds', bedRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/pharmacy', pharmacyRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/lab', labRoutes);
app.use('/api/offices', officeRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'HEALTHY', timestamp: new Date() },
    message: 'Yabatech Medical Center EHR-HMS API is operational',
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    message: `API route ${req.method} ${req.url} not found`,
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    data: null,
    message: err.message || 'Internal Server Error',
  });
});

export async function initApp() {
  await connectDB();
  const count = await User.countDocuments();
  if (count === 0) {
    console.log('Database empty. Running initial hospital seeder...');
    await runSeed(false);
  }
  return app;
}

if (process.argv[1] && process.argv[1].includes('server.js')) {
  initApp().then(() => {
    app.listen(PORT, () => {
      console.log(`🏥 Yabatech Medical Center EHR-HMS Server actively listening on port ${PORT}`);
    });
  }).catch((err) => {
    console.error('Failed to initialize server:', err);
    process.exit(1);
  });
}

export default app;
