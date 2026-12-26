import { Component, Input, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { FormsModule } from '@angular/forms';

import { AuthenticationWarningComponent } from '../../../authenticationwarning/authenticationwarning.component';
import { SpinnerComponent } from 'src/app/shared/spinner/spinner.component';
import { CommunityAdminService } from '../communityadmin.service';
import { SeasonService } from "src/app/season/season.service";

type PartialCommunityJson = {
    id: number;
    name: string;
    shortName: string;
    year: string;
    communityManager: {
        nickname: string;
    },
    season: {
        id: number;
        name: string;
        year: string;
    }
}

@Component({
    selector: 'app-community-update',
    templateUrl: './communityupdate.component.html',
    styleUrls: ['./communityupdate.component.css'],
    imports: [SpinnerComponent, AuthenticationWarningComponent, FormsModule],
    standalone: true,
})
export class CommunityUpdateComponent implements OnInit {

    model: Rest.CommunityJson | PartialCommunityJson = {
        id: 0,
        name: '',
        shortName: '',
        year: '',
        communityManager: {
            nickname: '' 
        },
        season: {
            id: 0,
            name: '',
            year: ''
        },
    };
    seasons: Array<Rest.SeasonJson> = [];

    loading = signal(true);
    error = signal(false);
    success = signal(false);

    @Input()
    set shortName(communityShortName: string) {
        this.communityAdminService.findCommunity(communityShortName).subscribe(
            (community: Rest.CommunityJson) => {
                this.model = community;
                this.selectCommunitySeason();
            },
            (error) => console.error(error),
            ()  => this.loading.set(false)
        );
    }

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private communityAdminService: CommunityAdminService,
        private seasonService: SeasonService)  {
    }

    ngOnInit() {
        this.seasonService.findSeasons().subscribe(
            (seasons) => {
                this.seasons = seasons.reverse();
                this.selectCommunitySeason();
            },
            (error) => console.error(error)
        );
    }

    compareSeasons(season: Rest.SeasonJson, selectedSeason: Rest.SeasonJson): boolean {
        return season?.id === selectedSeason?.id;
    }

    private selectCommunitySeason(): void {
        if (!this.model.season || this.seasons.length === 0) {
            return;
        }

        const selectedSeason = this.seasons.find(season => season.id === this.model.season.id);
        if (selectedSeason) {
            this.model.season = selectedSeason;
        }
    }

    selectedSeason(season: Rest.SeasonJson) {
        this.model.season = season;
    }
        
    updateCommunity() {
        console.log(this.model);
    }

    abort() {
        this.router.navigate(['chiefop/community']);
    }

    /*
    private fromPartyToCheckableParty(party: Rest.SeasonMemberJson): CheckableParty {
        const checkableParty = new CheckableParty();
        checkableParty.id = party.id;
        checkableParty.nickname = party.nickname;
        checkableParty.checked = false;
        return checkableParty;
    }

    private mapParties(parties: Array<Rest.SeasonMemberJson>, modelParties: Array<CheckableParty>) {
        modelParties.length = 0;
        for (const party of parties) {
            modelParties.push(this.fromPartyToCheckableParty(party));
        }
    }

    private collectCheckedParties(parties: Array<CheckableParty>): Array<Rest.SeasonMemberJson> {
        const checkedParties: Array<Rest.SeasonMemberJson> = [];
        parties.forEach(party => {
            if (party.checked) {
                const member: Rest.SeasonMemberJson = {
                    id: party.id,
                    nickname: party.nickname
                };
                checkedParties.push(member);
            }
        });
        return checkedParties;
    }
    */

    /*
    private findParties(id: number) {
        this.seasonManagerUpdateService
            .findParties(id)
            .subscribe(parties => this.mapParties(parties, this.model.parties));
    }

    private findPotentialParties(id: number) {
        this.seasonManagerUpdateService
            .findPotentialParties(id)
            .subscribe(parties => this.mapParties(parties, this.model.potentialParties));
    }
    */

    /*
    addUserSeason() {
        const members = this.collectCheckedParties(this.model.potentialParties);

        this.seasonManagerUpdateService
            .addUser(this.model.season.id, members)
            .subscribe(
                parties => {
                    this.mapParties(parties, this.model.parties);
                    this.findPotentialParties(this.model.season.id);
                },
                error => console.error(error));
    }

    removeUserSeason() {
        const members = this.collectCheckedParties(this.model.parties);

        this.seasonManagerUpdateService
            .removeUser(this.model.season.id, members)
            .subscribe(
                parties => {
                    this.mapParties(parties, this.model.parties);
                    this.findPotentialParties(this.model.season.id);
                },
                error => console.error(error));
    }
    */

}
