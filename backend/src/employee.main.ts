import { imports, Auth, adminOnly, Employee } from './shared';
import { Body, ConflictException, BadRequestException, Controller, Delete, Get, Module, OnModuleInit, Param, ParseIntPipe, Post, Put, Req, UnauthorizedException, UseGuards, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsBoolean, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
class EmployeeDto {
  @IsNotEmpty() nik: string;
  @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsNotEmpty() position: string;
  @IsIn(['ADMIN', 'EMPLOYEE']) role: string;
  @IsOptional() @MinLength(6) password?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

@Controller()
class EmployeeController implements OnModuleInit {
  constructor(@InjectRepository(Employee) private repo: Repository<Employee>, private jwt: JwtService) {}

  async onModuleInit() {
    if (await this.repo.countBy({ role: 'ADMIN' })) return;
    await this.repo.save({ nik: 'ADM001', name: 'Admin HRD', email: 'admin@kantor.com', position: 'HRD', role: 'ADMIN', password: await bcrypt.hash('admin123', 10) });
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    const user = await this.repo.findOne({ where: { email: dto.email, active: true }, select: { id: true, name: true, role: true, password: true } });
    if (!user || !(await bcrypt.compare(dto.password, user.password))) throw new UnauthorizedException('Email atau password salah');
    return { token: this.jwt.sign({ id: user.id }), user: { name: user.name, role: user.role } };
  }

  @Get('employees') @UseGuards(Auth)
  list(@Req() req) {
    adminOnly(req.user);
    return this.repo.find({ order: { name: 'ASC' } });
  }

  @Post('employees') @UseGuards(Auth)
  create(@Req() req, @Body() dto: EmployeeDto) {
    adminOnly(req.user);
    if (!dto.password) throw new BadRequestException('Password wajib diisi');
    return this.save(dto);
  }

  @Put('employees/:id') @UseGuards(Auth)
  update(@Req() req, @Param('id', ParseIntPipe) id: number, @Body() dto: EmployeeDto) {
    adminOnly(req.user);
    if (id === req.user.id && (dto.role !== 'ADMIN' || dto.active === false)) throw new BadRequestException('Tidak bisa mencabut akses akun sendiri');
    return this.save(dto, id);
  }

  @Delete('employees/:id') @UseGuards(Auth)
  async remove(@Req() req, @Param('id', ParseIntPipe) id: number) {
    adminOnly(req.user);
    if (id === req.user.id) throw new BadRequestException('Tidak bisa menonaktifkan akun sendiri');
    await this.repo.update(id, { active: false });
    return { ok: true };
  }

  private async save(dto: EmployeeDto, id?: number) {
    const { password, ...data } = dto;
    try {
      const saved = await this.repo.save({ ...data, id, ...(password && { password: await bcrypt.hash(password, 10) }) });
      return { id: saved.id };
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') throw new ConflictException('NIK atau email sudah dipakai');
      throw e;
    }
  }
}

@Module({ imports, controllers: [EmployeeController] })
class AppModule {}

(async () => {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3001);
})();
