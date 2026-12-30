import { Component, OnInit, signal } from '@angular/core';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';

import { map } from 'rxjs/operators';

import { PartyService } from '../party.service';
import { FormsModule, NgForm } from '@angular/forms';
import { SpinnerComponent } from 'src/app/shared/spinner/spinner.component';
import { AuthenticationWarningComponent } from 'src/app/authenticationwarning/authenticationwarning.component';

@Component({
    selector: 'party',
    templateUrl: './partyupdate.component.html',
    styleUrls: ['./partyupdate.component.css'],
    imports: [FormsModule, SpinnerComponent, AuthenticationWarningComponent],
    standalone: true,
})
export class PartyUpdateComponent implements OnInit {

    party: Rest.PartyJson = {
        id: 0,
        nickname: '',
        surname: '',
        name: '',
        phone: '',
        mail: '',
        password: '',
        title: '',
        emailNotificationEnabled: false,
    };
    loading = signal(true);
    error = signal(false);
    success = signal(false);

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private partyService: PartyService
    ) {
    }

    ngOnInit() {
        this.route.params.pipe(map(params => params['nickname'])).subscribe((nickname) => {
            this.partyService.findParty(id).subscribe((party: Rest.PartyJson) => {
                this.party = party;
                this.loading.set(false);
            });
        });
    }

    updateParty(form: NgForm) {
        this.loading.set(true);
        this.partyService.updateParty(this.party).subscribe({
            next: partyResponse => this.party = partyResponse,
            error: error => {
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
                form.form.markAsPristine();
                this.loading.set(false);
            }
        });
    }

    abort() {
        this.router.navigate(['./chiefop/party']);
    }

}
