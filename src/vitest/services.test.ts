import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { DummyServiceService } from '../app/dummy-service.service';
import { SessionService } from '../app/session/session.service';

describe('DummyServiceService', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [DummyServiceService] });
    });

    it('should be created', () => {
        expect(TestBed.inject(DummyServiceService)).toBeTruthy();
    });
});

describe('SessionService', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({});
    });

    it('should be created', () => {
        expect(TestBed.inject(SessionService)).toBeTruthy();
    });
});
