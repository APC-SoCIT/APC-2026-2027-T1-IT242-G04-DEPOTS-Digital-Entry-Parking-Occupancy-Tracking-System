import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @UseInterceptors(FileInterceptor('id_file'))
  async register(
    @Body() body: any,
    @UploadedFile() idFile: any,
  ) {
    // Validate required fields
    if (!body.full_name || !body.apc_id || !body.password) {
      throw new BadRequestException('Full name, APC ID, and password are required.');
    }

    // Validate file presence
    if (!idFile) {
      throw new BadRequestException('APC ID file is required.');
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(idFile.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PDF, JPG, and PNG are allowed.');
    }

    // Validate file size (10MB)
    const maxSize = 10 * 1024 * 1024;
    if (idFile.size > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit.');
    }

    return this.authService.register(
      {
        full_name: body.full_name,
        apc_id: body.apc_id,
        email: body.email || null,
        password: body.password,
      },
      idFile,
    );
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    return this.authService.me(req.user.userId);
  }
}