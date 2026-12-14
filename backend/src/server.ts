import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('Koneksi database MySQL (Prisma) berhasil.');
  } catch (err) {
    console.error('Gagal terhubung ke MySQL:', err);
  }

  app.listen(env.PORT, () => {
    console.log(`Server BusTrip Polinela berjalan pada http://localhost:${env.PORT}`);
    console.log(`REST API tersedia pada http://localhost:${env.PORT}/api/v1`);
  });
}

bootstrap();
