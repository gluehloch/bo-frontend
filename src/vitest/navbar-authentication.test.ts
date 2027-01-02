import { AfterViewChecked, ChangeDetectorRef, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthenticationComponent } from '../app/authentication/authentication.component';
import { AuthenticationService } from '../app/authentication/authentication.service';
import { NavbarComponent } from '../app/navbar/navbar.component';
import { NavigationRouterService } from '../app/navigationrouter.service';
import { SessionService } from '../app/session/session.service';
import { USERROLE } from '../app/user-role.enum';

@Component({ selector: 'test-response-delivery', template: '' })
class ResponseDelivery implements AfterViewChecked {
    private readonly changeDetector = inject(ChangeDetectorRef);
    private deliver: (() => void) | undefined;

    deliverOnCheck(callback: () => void) {
        this.deliver = callback;
        this.changeDetector.markForCheck();
    }

    ngAfterViewChecked() {
        const deliver = this.deliver;
        this.deliver = undefined;
        deliver?.();
    }
}

@Component({
    imports: [NavbarComponent, AuthenticationComponent, ResponseDelivery],
    template: '<app-navbar /><app-authentication /><test-response-delivery />'
})
class LoginPage {}

describe('Navbar authentication state', () => {
    it('updates the administrator menu and login label after login and logout', async () => {
        const token: Rest.SecurityTokenJson = {
            nickname: 'player',
            role: 'ADMIN',
            loginTime: '2024-01-01T12:00:00Z',
            token: 'token'
        };
        const loginResponse = new Subject<Rest.SecurityTokenJson>();
        let authorized = false;
        const session = {
            isAuthorized: () => authorized,
            readCredentials: () => token,
            getUserRole: () => authorized ? USERROLE.ADMIN : USERROLE.UNKNOWN,
            storeCredentials: () => { authorized = true; },
            clearCredentials: () => { authorized = false; },
            redirectUrl: undefined
        };
        const authentication = {
            login: () => loginResponse.asObservable(),
            logout: () => of(token)
        };
        await TestBed.configureTestingModule({
            imports: [LoginPage],
            providers: [
                provideRouter([]),
                NavigationRouterService,
                { provide: SessionService, useValue: session },
                { provide: AuthenticationService, useValue: authentication }
            ]
        }).compileComponents();
        const navigation = TestBed.inject(NavigationRouterService);
        vi.spyOn(navigation, 'activate').mockImplementation(() => undefined);
        const fixture = TestBed.createComponent(LoginPage);
        fixture.autoDetectChanges();
        await fixture.whenStable();

        const host: HTMLElement = fixture.nativeElement;
        const delivery: ResponseDelivery = fixture.debugElement.query(By.directive(ResponseDelivery)).componentInstance;
        expect(host.querySelector('nav')?.textContent).not.toContain('Admin');
        host.querySelector('form[name="loginform"]')?.dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
        );
        delivery.deliverOnCheck(() => loginResponse.next(token));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(host.querySelector('nav')?.textContent).toContain('Admin');
        expect(host.querySelector('nav')?.textContent).toContain('Logout player');

        delivery.deliverOnCheck(() => host.querySelector('form[name="logoutform"]')?.dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
        ));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(host.querySelector('nav')?.textContent).not.toContain('Admin');
        expect(host.querySelector('nav')?.textContent).toContain('Login');
    });
});
