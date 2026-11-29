import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { SendEmailOptions } from './interfaces';
import { handleError } from '../common/helpers';
@Injectable()
export class SendEmailService {
  private readonly resend: Resend | null;;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');

    this.resend = apiKey ? new Resend(apiKey) : null;
  }

  async sendEmail(options: SendEmailOptions): Promise<void> {
    const { to, subject, htmlBody } = options;

    if (!this.resend) {
      throw new InternalServerErrorException(
        'El servicio de correo no está configurado'
      );
    }

    try {
      const { data, error } = await this.resend.emails.send({
        from: `Tech Support <${this.configService.getOrThrow<string>('MAILER_EMAIL')}>`,
        to,
        subject,
        html: htmlBody,
      });

      if (error) {
        console.error('Resend error:', error);
        throw new InternalServerErrorException('Could not send email');
      }

      console.log('Email sent successfully:', data);
    } catch (error) {
      console.error('Send email error:', error);
      handleError(error);
    }
  }
}
