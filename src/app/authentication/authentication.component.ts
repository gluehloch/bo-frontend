import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthenticationService } from './authentication.service';
import { NavigationRouterService } from '../navigationrouter.service';

import { USERROLE } from '../user-role.enum';

import { environment } from '../../environments/environment';
import { SessionService } from '../session/session.service';
import { form, FormField, required } from '@angular/forms/signals';
import { DatePipe } from '@angular/common';

class AuthenticationModel {
    lastlogin = '';
    token = '';
    authenticationTries = 0;
    authenticated = false;
    admin = false;
}

type AuthenticationForm = {
    nickname: string;
    password: string;
};

@Component({
    selector: 'app-authentication',
    templateUrl: './authentication.component.html',
    styleUrls: ['./authentication.component.css'],
    imports: [FormField, DatePipe],
    standalone: true,
})
export class AuthenticationComponent implements OnInit {

    dateTimeFormat = environment.dateTimeFormat;
    authenticationModel: WritableSignal<AuthenticationModel> = signal(new AuthenticationModel());
    readonly credentials: WritableSignal<AuthenticationForm> = signal({ nickname: '', password: '' });
    readonly loginForm = form(this.credentials, (path) => {
        required(path.nickname);
        required(path.password);
    });

    constructor(
        private router: Router,
        private sessionService: SessionService,
        private authenticationService: AuthenticationService,
        private navigationRouterService: NavigationRouterService) {
    }

    ngOnInit() {
        this.init();
        this.navigationRouterService.activate(NavigationRouterService.ROUTE_LOGIN);
    }

    init() {
        if (this.sessionService.isAuthorized()) {
            const securityToken = this.sessionService.readCredentials();
            this.authenticationModel.update((model) => ({
                ...model,
                authenticated: true,
                token: securityToken.token,
                lastlogin: securityToken.loginTime,
                admin: (this.sessionService.getUserRole() === USERROLE.ADMIN)
            }));
            this.credentials.update((credentials) => ({ ...credentials, nickname: securityToken.nickname }));
        } else {
            this.clearAuthenticationModel();
            this.credentials.set({ nickname: '', password: '' });
        }
    }

    login() {
        const login = this.credentials();

        this.authenticationService.login(login)
            .subscribe({
                next: (securityToken: Rest.SecurityTokenJson) => {
                    if (securityToken.token === 'no_authorization') {
                        console.log('Login was not successful');
                        this.sessionService.clearCredentials();
                    } else {
                        console.log('Login success!');
                        this.sessionService.storeCredentials(securityToken);
                        this.navigationRouterService.login();

                        this.authenticationModel.update((model) => ({
                            ...model,
                            authenticated: true,
                            token: securityToken.token,
                            lastlogin: securityToken.loginTime,
                            admin: (this.sessionService.getUserRole() === USERROLE.ADMIN)
                        }));
                        this.credentials.update((credentials) => ({ ...credentials, nickname: securityToken.nickname }));
                        if (this.sessionService.redirectUrl) {
                            const url = this.sessionService.redirectUrl || '';
                            this.sessionService.redirectUrl = '';
                            this.router.navigateByUrl(url);
                        }
                    }
                },
                error: (errorResponse) => {
                    console.log('Login failed with error:', errorResponse);
                    this.authenticationModel.update((model) => ({
                        ...model,
                        authenticationTries: model.authenticationTries + 1
                    }));
                }
            });
    }

    logout() {
        this.authenticationModel.update((model) => ({
            ...model,
            authenticationTries: 0
        }));

        if (this.sessionService.isAuthorized()) {
            const logout = {
                nickname: this.credentials().nickname,
                token: this.authenticationModel().token
            };

            this.authenticationService.logout(logout)
                .subscribe({
                    next: (securityToken: Rest.SecurityTokenJson) => {
                        this.sessionService.clearCredentials();
                        this.navigationRouterService.logout();
                        this.clearAuthenticationModel();
                        this.credentials.set({ nickname: '', password: '' });
                        console.log('Logout successful.', securityToken);
                    },
                    error: (errorResponse) => {
                        this.sessionService.clearCredentials();
                        this.navigationRouterService.logout();
                        this.clearAuthenticationModel();
                        this.credentials.set({ nickname: '', password: '' });
                        console.log('Logout not so successful. Server responsed with an error.', errorResponse);
                    }
                });
        }
    }

    private clearAuthenticationModel() {
        this.authenticationModel.update((model) => ({
            ...model,
            authenticated: false,
            token: '',
            lastlogin: '',
            admin: false
        }));
    }

    get diagnostic() {
        return JSON.stringify({ ...this.credentials(), ...this.authenticationModel() });
    }

}
