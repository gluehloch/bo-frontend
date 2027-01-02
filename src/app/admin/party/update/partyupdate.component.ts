import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';

import { map } from 'rxjs/operators';

import { PartyService } from '../party.service';
import { SpinnerComponent } from 'src/app/shared/spinner/spinner.component';
import { AuthenticationWarningComponent } from 'src/app/authenticationwarning/authenticationwarning.component';
import { disabled, form, FormField, required } from '@angular/forms/signals';

@Component({
    selector: 'party',
    templateUrl: './partyupdate.component.html',
    styleUrls: ['./partyupdate.component.css'],
    imports: [FormField, SpinnerComponent, AuthenticationWarningComponent],
    standalone: true,
})
export class PartyUpdateComponent implements OnInit {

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
    readonly partyForm = form(this.party, (path) => {
        required(path.nickname);
        disabled(path.nickname)
        required(path.surname);
        required(path.name);
        required(path.mail);
    });

    readonly loading = signal(true);
    readonly error = signal(false);
    readonly success = signal(false);

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private partyService: PartyService
    ) {
    }

    ngOnInit() {
        this.route.params.pipe(map(params => params['nickname'])).subscribe((nickname) => {
            this.partyService.findParty(nickname).subscribe((party: Rest.PartyJson) => {
                this.party.update(current => ({ ...current, ...party }))
                this.loading.set(false);
                console.log('Party loaded:', party);
            });
        });
    }

    updateParty() {
        this.loading.set(true);
        this.partyService.updateParty(this.party()).subscribe({
            next: partyResponse => { this.party.update(current => ({ ...current, ...partyResponse })) },
            error: error => {
                this.success.set(false); // error und success? Braucht man beides?
                console.error('Request completed with an error.', { error });
                this.loading.set(false);
                if (error?.status === 400) {
                    this.error.set(true);
                }
                if (error?.error?.USER_MAIL_IS_NOT_VALID) {
                    console.error(error?.error?.USER_MAIL_IS_NOT_VALID);
                }
            },
            complete: () => {
                console.info('Request completed successfully.');
                this.partyForm().reset();
                this.success.set(true);
                this.loading.set(false);
            }
        });
    }

    abort() {
        this.router.navigate(['./chiefop/party']);
    }

}
