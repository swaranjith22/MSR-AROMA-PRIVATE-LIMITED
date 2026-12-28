import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common'
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Request, Response } from 'express'
import {
  AuthenticatedOnly,
  AuthenticatedRequest,
  CurrentUser,
  Public,
} from '../../common/decorators/access.decorator'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  ResetPasswordDto,
} from './auth.dto'
import { AuthService, AuthSessionResult } from './auth.service'
import { allowedOrigins } from '../../common/utils/config'
import { DEVELOPMENT_ACCOUNTS, localDevelopmentAccountsVisible } from './development-accounts'

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('development-accounts')
  developmentAccounts() {
    if (!localDevelopmentAccountsVisible()) throw new NotFoundException()
    return DEVELOPMENT_ACCOUNTS
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Authenticate using email/employee ID and password' })
  async login(@Body() body: LoginDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.login(body, request)
    this.setRefreshCookie(response, result)
    return result.response
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth('refresh')
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertBrowserRequest(request)
    const refreshToken = request.cookies?.msr_refresh
    if (typeof refreshToken !== 'string') throw new UnauthorizedException()
    const result = await this.auth.refresh(refreshToken, request)
    this.setRefreshCookie(response, result)
    return result.response
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertBrowserRequest(request)
    await this.auth.logout(request.cookies?.msr_refresh, request)
    this.clearRefreshCookie(response)
  }

  @AuthenticatedOnly()
  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertBrowserRequest(request)
    await this.auth.logoutAll(user, request)
    this.clearRefreshCookie(response)
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() body: ForgotPasswordDto, @Req() request: Request) {
    return this.auth.forgotPassword(body.email, request)
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() body: ResetPasswordDto, @Req() request: Request) {
    return this.auth.resetPassword(body, request)
  }

  @AuthenticatedOnly()
  @Post('change-password')
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ChangePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.changePassword(user, body, request)
    this.clearRefreshCookie(response)
    return result
  }

  @AuthenticatedOnly()
  @Get('password-policy')
  passwordPolicy(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.passwordPolicy(user)
  }

  @AuthenticatedOnly()
  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.publicUser(user.id, user.companyId)
  }

  @AuthenticatedOnly()
  @Get('sessions')
  @ApiCookieAuth('refresh')
  async sessions(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.sessions(user)
  }

  @AuthenticatedOnly()
  @Delete('sessions/:id')
  async revokeSession(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Req() request: Request) {
    return this.auth.revokeSession(user, id, request)
  }

  private setRefreshCookie(response: Response, result: AuthSessionResult) {
    response.cookie('msr_refresh', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: result.refreshExpiresAt.getTime() - Date.now(),
    })
  }

  private clearRefreshCookie(response: Response) {
    response.clearCookie('msr_refresh', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
    })
  }

  private assertBrowserRequest(request: Request) {
    if (request.headers['x-csrf-protection'] !== '1' || !request.headers.origin) {
      throw new UnauthorizedException('A same-origin browser request is required.')
    }
    if (!allowedOrigins().includes(request.headers.origin)) {
      throw new UnauthorizedException('Untrusted browser origin.')
    }
  }
}
