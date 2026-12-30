import { HTTP_INTERCEPTORS, HttpClient, HttpErrorResponse, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BetofficeRequestInterceptor } from './betoffice-request-interceptor';
import { SessionService } from '../session/session.service';

describe('BetofficeRequestInterceptor', () => {
    let http: HttpClient;
    let backend: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptorsFromDi()),
                provideHttpClientTesting(),
                { provide: HTTP_INTERCEPTORS, useClass: BetofficeRequestInterceptor, multi: true },
                { provide: SessionService, useValue: { readCredentials: () => ({ token: 'token', nickname: 'player' }) } }
            ]
        });
        http = TestBed.inject(HttpClient);
        backend = TestBed.inject(HttpTestingController);
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        backend.verify();
        vi.restoreAllMocks();
    });

    it('sends one request per subscription and forwards the response', () => {
        const response = vi.fn();
        const request = http.post('/authentication/logout', { nickname: 'player' });
        backend.expectNone('/authentication/logout');

        request.subscribe(response);

        const outgoing = backend.expectOne('/authentication/logout');
        expect(outgoing.request.headers.get('Authorization')).toBe('Bearer token');
        outgoing.flush({ success: true });
        expect(response).toHaveBeenCalledWith({ success: true });
    });

    it('logs and forwards authorization errors', () => {
        const onError = vi.fn();
        http.post('/authentication/logout', {}).subscribe({ error: onError });

        backend.expectOne('/authentication/logout').flush('Forbidden', { status: 403, statusText: 'Forbidden' });

        expect(onError).toHaveBeenCalledTimes(1);
        expect(onError.mock.calls[0][0]).toBeInstanceOf(HttpErrorResponse);
        expect(console.error).toHaveBeenCalledWith(
            'Authentication error / user authentication failed: ',
            onError.mock.calls[0][0]
        );
    });
});
