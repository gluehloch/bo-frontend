import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthenticationComponent } from './authentication.component';
import { AuthenticationService } from './authentication.service';
import { NavigationRouterService } from '../navigationrouter.service';
import { SessionService } from '../session/session.service';
import { USERROLE } from '../user-role.enum';

describe('AuthenticationComponent', () => {
    let component: AuthenticationComponent;
    let fixture: ComponentFixture<AuthenticationComponent>;
    let authenticationService: jasmine.SpyObj<AuthenticationService>;
    let sessionService: jasmine.SpyObj<SessionService>;
    let navigation: jasmine.SpyObj<NavigationRouterService>;
    let router: jasmine.SpyObj<Router>;

    const token: Rest.SecurityTokenJson = {
        nickname: 'CanonicalName',
        role: 'ADMIN',
        loginTime: '2024-01-01T12:00:00Z',
        token: 'token'
    };

    beforeEach(waitForAsync(() => {
        authenticationService = jasmine.createSpyObj('AuthenticationService', ['login', 'logout']);
        sessionService = jasmine.createSpyObj('SessionService', [
            'isAuthorized', 'readCredentials', 'getUserRole', 'storeCredentials', 'clearCredentials'
        ]);
        navigation = jasmine.createSpyObj('NavigationRouterService', ['activate', 'login', 'logout']);
        router = jasmine.createSpyObj('Router', ['navigateByUrl']);
        sessionService.isAuthorized.and.returnValue(false);
        sessionService.getUserRole.and.returnValue(USERROLE.ADMIN);

        TestBed.configureTestingModule({
            imports: [AuthenticationComponent],
            providers: [
                { provide: AuthenticationService, useValue: authenticationService },
                { provide: SessionService, useValue: sessionService },
                { provide: NavigationRouterService, useValue: navigation },
                { provide: Router, useValue: router }
            ]
        }).compileComponents();
    }));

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
        authenticationService.login.and.returnValue(of({ ...token, token: 'no_authorization' }));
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
        authenticationService.login.and.returnValue(of({ ...token, token: 'no_authorization' }));
        createComponent();
        setInput('#nickname', 'player');

        expect(component.loginForm.password().invalid()).toBeTrue();
        submit('form[name="loginform"]');

        expect(authenticationService.login).toHaveBeenCalledTimes(1);
        expect(authenticationService.login).toHaveBeenCalledWith({ nickname: 'player', password: '' });
    });

    it('uses the returned nickname and clears the form after logout', () => {
        authenticationService.login.and.returnValue(of(token));
        authenticationService.logout.and.returnValue(of(token));
        sessionService.redirectUrl = '/profile';
        createComponent();
        setInput('#nickname', 'player');
        setInput('#password', 'secret');

        submit('form[name="loginform"]');
        expect(sessionService.storeCredentials).toHaveBeenCalledWith(token);
        expect(navigation.login).toHaveBeenCalled();
        expect(router.navigateByUrl).toHaveBeenCalledWith('/profile');
        expect(fixture.nativeElement.textContent).toContain('Du bist als CanonicalName angemeldet.');

        sessionService.isAuthorized.and.returnValue(true);
        submit('form[name="logoutform"]');
        expect(authenticationService.logout).toHaveBeenCalledWith({ nickname: 'CanonicalName', token: 'token' });
        expect(component.credentials()).toEqual({ nickname: '', password: '' });
        expect((fixture.nativeElement.querySelector('#password') as HTMLInputElement).value).toBe('');
        expect(navigation.logout).toHaveBeenCalled();
    });

    it('restores a session and clears credentials when logout fails', () => {
        sessionService.isAuthorized.and.returnValue(true);
        sessionService.readCredentials.and.returnValue(token);
        authenticationService.logout.and.returnValue(throwError(new Error('logout failed')));
        createComponent();
        expect(fixture.nativeElement.textContent).toContain('Du bist als CanonicalName angemeldet.');

        submit('form[name="logoutform"]');

        expect(sessionService.clearCredentials).toHaveBeenCalled();
        expect(navigation.logout).toHaveBeenCalled();
        expect(component.credentials()).toEqual({ nickname: '', password: '' });
    });
});
