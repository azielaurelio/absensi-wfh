import 'dotenv/config';
import 'reflect-metadata';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Column, DataSource, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar' }) nik: string;
  @Column({ type: 'varchar' }) name: string;
  @Column({ type: 'varchar' }) email: string;
  @Column({ type: 'varchar', select: false }) password: string;
  @Column({ type: 'varchar' }) position: string;
  @Column({ type: 'varchar', default: 'EMPLOYEE' }) role: string;
  @Column({ type: 'boolean', default: true }) active: boolean;
}

@Entity('attendances')
export class Attendance {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) employeeId: number;
  @Column({ type: 'date' }) date: string;
  @Column({ type: 'varchar' }) type: string;
  @Column({ type: 'datetime' }) createdAt: Date;
  @Column({ type: 'varchar' }) photo: string;
  @ManyToOne(() => Employee) @JoinColumn({ name: 'employeeId' }) employee: Employee;
}

export const imports = [
  TypeOrmModule.forRoot({
    type: process.env.DB_TYPE as 'mysql',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    entities: [Employee, Attendance],
  }),
  TypeOrmModule.forFeature([Employee, Attendance]),
  JwtModule.register({ global: true, secret: process.env.JWT_SECRET, signOptions: { expiresIn: '8h' } }),
];

@Injectable()
export class Auth implements CanActivate {
  constructor(private jwt: JwtService, private db: DataSource) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    let id: number;
    try {
      id = this.jwt.verify(req.headers.authorization?.split(' ')[1]).id;
    } catch {
      throw new UnauthorizedException('Silakan login ulang');
    }
    req.user = await this.db.getRepository(Employee).findOneBy({ id, active: true });
    if (!req.user) throw new UnauthorizedException('Akun tidak aktif');
    return true;
  }
}

export const adminOnly = (user: Employee) => {
  if (user.role !== 'ADMIN') throw new ForbiddenException('Khusus admin HRD');
};
