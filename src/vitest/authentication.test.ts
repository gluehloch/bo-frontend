import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthenticationComponent } from '../app/authentication/authentication.component';
import { AuthenticationService } from '../app/authentication/authentication.service';
import { NavigationRouterService } from '../app/navigationrouter.service';
import { SessionService } from '../app/session/session.service';
import { USERROLE } from '../app/user-role.enum';

describe('AuthenticationComponent', () => {
    let component: AuthenticationComponent;
    let fixture: ComponentFixture<AuthenticationComponent>;

    const token: Rest.SecurityTokenJson = {
        nickname: 'CanonicalName',
        role: 'ADMIN',
        loginTime: '2024-01-01T12:00:00Z',
        token: 'token'
    };

    let authenticationService: {
        login: ReturnType<typeof vi.fn<AuthenticationService['login']>>;
        logout: ReturnType<typeof vi.fn<AuthenticationService['logout']>>;
    };
    let sessionService: {
        isAuthorized: ReturnType<typeof vi.fn<SessionService['isAuthorized']>>;
        readCredentials: ReturnType<typeof vi.fn<SessionService['readCredentials']>>;
        getUserRole: ReturnType<typeof vi.fn<SessionService['getUserRole']>>;
        storeCredentials: ReturnType<typeof vi.fn<SessionService['storeCredentials']>>;
        clearCredentials: ReturnType<typeof vi.fn<SessionService['clearCredentials']>>;
        redirectUrl: string | undefined;
    };
    let navigation: {
        activate: ReturnType<typeof vi.fn<NavigationRouterService['activate']>>;
        login: ReturnType<typeof vi.fn<NavigationRouterService['login']>>;
        logout: ReturnType<typeof vi.fn<NavigationRouterService['logout']>>;
    };
    let router: { navigateByUrl: ReturnType<typeof vi.fn<Router['navigateByUrl']>> };

    beforeEach(async () => {
        authenticationService = {
            login: vi.fn<AuthenticationService['login']>(),
            logout: vi.fn<AuthenticationService['logout']>()
        };
        sessionService = {
            isAuthorized: vi.fn<SessionService['isAuthorized']>().mockReturnValue(false),
            readCredentials: vi.fn<SessionService['readCredentials']>(),
            getUserRole: vi.fn<SessionService['getUserRole']>().mockReturnValue(USERROLE.ADMIN),
            storeCredentials: vi.fn<SessionService['storeCredentials']>(),
            clearCredentials: vi.fn<SessionService['clearCredentials']>(),
            redirectUrl: undefined
        };
        navigation = {
            activate: vi.fn<NavigationRouterService['activate']>(),
            login: vi.fn<NavigationRouterService['login']>(),
            logout: vi.fn<NavigationRouterService['logout']>()
        };
        router = { navigateByUrl: vi.fn<Router['navigateByUrl']>() };

        await TestBed.configureTestingModule({
            imports: [AuthenticationComponent],
            providers: [
                { provide: AuthenticationService, useValue: authenticationService },
                { provide: SessionService, useValue: sessionService },
                { provide: NavigationRouterService, useValue: navigation },
                { provide: Router, useValue: router }
            ]
        }).compileComponents();
    });

    function createComponent() {
        fixture = TestBed.createComponent(AuthenticationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    function setInput(id: string, value: string) {
        const input: HTMLInputElement = fixture.nativeElement.querySelector(id);
        input.value = value;
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
    }

    function submit(selector: string) {
        const form: HTMLFormElement = fixture.nativeElement.querySelector(selector);
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        fixture.detectChanges();
    }

    it('submits the signal form values and displays a failed login', () => {
        authenticationService.login.mockReturnValue(of({ ...token, token: 'no_authorization' }));
        createComponent();
        setInput('#nickname', 'player');
        setInput('#password', 'secret');

        submit('form[name="loginform"]');

        expect(authenticationService.login).toHaveBeenCalledTimes(1);
        expect(authenticationService.login).toHaveBeenCalledWith({ nickname: 'player', password: 'secret' });
        expect(sessionService.clearCredentials).toHaveBeenCalled();
        expect(fixture.nativeElement.textContent).toContain('Der Login-Versuch ist fehlgeschlagen.');
    });

    it('retains the existing ability to submit an empty password', () => {
        authenticationService.login.mockReturnValue(of({ ...token, token: 'no_authorization' }));
        createComponent();
        setInput('#nickname', 'player');

        expect(component.loginForm.password().invalid()).toBe(true);
        submit('form[name="loginform"]');

        expect(authenticationService.login).toHaveBeenCalledTimes(1);
        expect(authenticationService.login).toHaveBeenCalledWith({ nickname: 'player', password: '' });
    });

    it('uses the returned nickname and clears the form after logout', () => {
        authenticationService.login.mockReturnValue(of(token));
        authenticationService.logout.mockReturnValue(of(token));
        sessionService.redirectUrl = '/profile';
        createComponent();
        setInput('#nickname', 'player');
        setInput('#password', 'secret');

        submit('form[name="loginform"]');
        expect(sessionService.storeCredentials).toHaveBeenCalledWith(token);
        expect(navigation.login).toHaveBeenCalled();
        expect(router.navigateByUrl).toHaveBeenCalledWith('/profile');
        expect(fixture.nativeElement.textContent).toContain('Du bist als CanonicalName angemeldet.');

        sessionService.isAuthorized.mockReturnValue(true);
        submit('form[name="logoutform"]');
        expect(authenticationService.logout).toHaveBeenCalledWith({ nickname: 'CanonicalName', token: 'token' });
        expect(component.credentials()).toEqual({ nickname: '', password: '' });
        expect((fixture.nativeElement.querySelector('#password') as HTMLInputElement).value).toBe('');
        expect(navigation.logout).toHaveBeenCalled();
    });

    it('restores a session and clears credentials when logout fails', () => {
        sessionService.isAuthorized.mockReturnValue(true);
        sessionService.readCredentials.mockReturnValue(token);
        authenticationService.logout.mockReturnValue(throwError(new Error('logout failed')));
        createComponent();
        expect(fixture.nativeElement.textContent).toContain('Du bist als CanonicalName angemeldet.');

        submit('form[name="logoutform"]');

        expect(sessionService.clearCredentials).toHaveBeenCalled();
        expect(navigation.logout).toHaveBeenCalled();
        expect(component.credentials()).toEqual({ nickname: '', password: '' });
    });
});
