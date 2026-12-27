import { imports, Auth, adminOnly, Attendance } from './shared';
import { BadRequestException, Body, ConflictException, Controller, Get, Module, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FileInterceptor, NestExpressApplication } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { writeFile } from 'fs/promises';

mkdirSync('uploads', { recursive: true });

@Controller()
@UseGuards(Auth)
class AttendanceController {
  constructor(@InjectRepository(Attendance) private repo: Repository<Attendance>) {}

  @Post('attendance')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async submit(@Req() req, @UploadedFile() file: any, @Body('type') type: string) {
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png' }[file?.mimetype as string];
    if (!ext) throw new BadRequestException('Foto wajib JPG/PNG');
    if (!['MASUK', 'PULANG'].includes(type)) throw new BadRequestException('Jenis absen salah');
    const now = new Date();
    const date = now.toLocaleDateString('en-CA');
    const key = { employeeId: req.user.id, date, type };
    if (await this.repo.existsBy(key)) throw new ConflictException(`Sudah absen ${type} hari ini`);
    const photo = `${randomUUID()}.${ext}`;
    await writeFile(`uploads/${photo}`, file.buffer);
    await this.repo.insert({ ...key, createdAt: now, photo });
    return { ok: true };
  }

  @Get('attendance/me')
  mine(@Req() req) {
    return this.repo.find({ where: { employeeId: req.user.id }, order: { createdAt: 'DESC' }, take: 60 });
  }

  @Get('attendance')
  all(@Req() req, @Query('date') date?: string) {
    adminOnly(req.user);
    return this.repo.find({ where: date ? { date } : {}, relations: { employee: true }, order: { createdAt: 'DESC' }, take: 500 });
  }
}

@Module({ imports, controllers: [AttendanceController] })
class AppModule {}

(async () => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets('uploads', { prefix: '/uploads' });
  await app.listen(3002);
})();
