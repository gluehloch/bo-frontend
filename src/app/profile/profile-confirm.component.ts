import { Component, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";

import { ActivatedRoute, Router } from "@angular/router";

import { SpinnerComponent } from "../shared/spinner/spinner.component";
import { NavigationRouterService } from "../navigationrouter.service";
import { AuthenticationWarningComponent } from "../authenticationwarning/authenticationwarning.component";

import { ProfileService } from "./profile.service";
import { SessionService } from "../session/session.service";

@Component({
    selector: 'profil',
    templateUrl: './profile-confirm.component.html',
    imports: [FormsModule, SpinnerComponent, AuthenticationWarningComponent],
    standalone: true,
})
export class ProfileConfirmComponent implements OnInit {

    contentReady = signal(false);
    userProfile: Rest.UserProfileJson | undefined;
    confirmationToken: string | undefined;
    error: string | undefined;

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private sessionService: SessionService,
        private profileService: ProfileService,
        private navigationRouterService: NavigationRouterService) {
    }
    
    ngOnInit() {
        this.confirmationToken = this.route.snapshot.paramMap.get('confirmationToken') || undefined;
        this.profileService.findProfile(this.sessionService.getNickname()).subscribe({
            next: (profile) => {
                this.userProfile = profile;
                console.log('Profile: ', profile);
            },
            error: (error) => {
                this.handleRequestError(error, 'Das Profil konnte nicht geladen werden. Bitte versuchen Sie es später erneut.');
            },
            complete: () => {
                this.contentReady.set(true);
            }
        });
    }

    confirmUpdateProfile(): void {
        this.error = undefined;
        if (!this.userProfile || !this.confirmationToken) {
            this.error = 'Die E-Mail-Änderung kann nicht bestätigt werden. Der Bestätigungslink ist ungültig oder unvollständig.';
            return;
        }

        this.contentReady.set(false);
        this.profileService.confirmUupdateProfile(this.userProfile.nickname, this.confirmationToken).subscribe({
            next: (profile) => {
                console.log('Profile updated: ', profile);
                this.router.navigate(['/profile']);
            },
            error: (error) => {
                this.handleRequestError(error, 'Die E-Mail-Änderung konnte nicht bestätigt werden. Bitte versuchen Sie es erneut.');
            },
            complete: () => {
                this.contentReady.set(true);
            },
        });
    }

    abort(): void {
        this.error = undefined;
        if (!this.userProfile) {
            this.error = 'Das Profil konnte nicht geladen werden. Bitte versuchen Sie es später erneut.';
            return;
        }

        this.contentReady.set(false);
        this.profileService.abortUpdateProfile(this.userProfile.nickname).subscribe({
            next: (profile) => {
                console.log('Profile updated: ', profile);
                this.router.navigate(['/profile']);
            },
            error: (error) => {
                this.handleRequestError(error, 'Die E-Mail-Änderung konnte nicht abgebrochen werden. Bitte versuchen Sie es erneut.');
            },
            complete: () => {
                this.contentReady.set(true);
            },
        });
    }

    private handleRequestError(error: unknown, message: string): void {
        console.error('Request failed: ', error);
        this.error = message;
        this.contentReady.set(true);
    }

}
