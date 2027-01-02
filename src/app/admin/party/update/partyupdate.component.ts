import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';

import { map } from 'rxjs/operators';

import { PartyService } from '../party.service';
import { SpinnerComponent } from 'src/app/shared/spinner/spinner.component';
import { AuthenticationWarningComponent } from 'src/app/authenticationwarning/authenticationwarning.component';
import { disabled, form, FormRoot, FormField, required, submit } from '@angular/forms/signals';

@Component({
    selector: 'party',
    templateUrl: './partyupdate.component.html',
    styleUrls: ['./partyupdate.component.css'],
    imports: [FormRoot, FormField, SpinnerComponent, AuthenticationWarningComponent],
    standalone: true,
})
export class PartyUpdateComponent implements OnInit {

    private readonly partyService = inject(PartyService);
    private readonly router = inject(Router);
    private readonly activatedRoute = inject(ActivatedRoute);

    readonly party: WritableSignal<Rest.PartyJson> = signal({
        id: 0,
        nickname: '',
        surname: '',
        name: '',
        phone: '',
        mail: '',
        password: '',
        title: '',
        emailNotificationEnabled: false,
    });
    readonly partyForm = form(
        this.party, 
        (path) => {
            required(path.nickname);
            disabled(path.nickname)
            required(path.surname);
            required(path.name);
            required(path.mail);
        }, {
            submission: {
                action: async() => {
                    this.error.set(false);
                    this.success.set(false);
                    this.loading.set(true);
                    try {
                        const partyResponse = await this.partyService.updateParty(this.party()).toPromise();
                        this.party.update(current => ({ ...current, ...partyResponse }));
                        this.partyForm().reset();
                        this.success.set(true);
                        return undefined;
                    } catch (error: unknown) {
                        this.error.set(true);
                        if (error instanceof HttpErrorResponse 
                            && error.status === 400
                            && error.error?.USER_MAIL_IS_NOT_VALID
                        ) {
                            return [{
                                fieldTree: this.partyForm.mail,
                                kind: 'server',
                                message: 'Bitte geben Sie eine gültige E-Mail Adresse ein.',
                            }];
                        }
                        console.error('Could not update party.', {error});
                        return undefined;
                    } finally {
                        this.loading.set(false);
                    }
                }
            }
        }
    );

    readonly loading = signal(true);
    readonly error = signal(false);
    readonly success = signal(false);

    ngOnInit() {
        this.activatedRoute.params.pipe(map(params => params['nickname'])).subscribe((nickname) => {
            this.partyService.findParty(nickname).subscribe((party: Rest.PartyJson) => {
                this.party.update(current => ({ ...current, ...party }))
                this.loading.set(false);
                console.log('Party loaded:', party);
            });
        });
    }

    updateParty() {
        this.error.set(false);
        this.success.set(false);
        this.loading.set(true);
    }

    abort() {
        this.router.navigate(['./chiefop/party']);
    }

}
