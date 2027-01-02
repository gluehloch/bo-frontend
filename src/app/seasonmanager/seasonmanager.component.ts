import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { map } from 'rxjs/operators';

import { SeasonManagerService } from './seasonmanager.service';
import { NavigationRouterService } from '../navigationrouter.service';

import { environment } from '../../environments/environment';
import { Sorting } from '../betoffice-json/model/Sorting';

import { AuthenticationWarningComponent } from '../authenticationwarning/authenticationwarning.component';

@Component({
    selector: 'app-season-manager',
    templateUrl: './seasonmanager.component.html',
    styleUrls: ['./seasonmanager.component.css'],
    imports: [AuthenticationWarningComponent],
    standalone: true,
})
export class SeasonManagerComponent implements OnInit {

    seasons: WritableSignal<Array<Rest.SeasonJson>> = signal(new Array<Rest.SeasonJson>());

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private seasonManagerService: SeasonManagerService,
        private navigationRouterService: NavigationRouterService) {
  }

    ngOnInit(): void {
        console.log('SeasonManagerComponent::ngOnInit');
        this.seasonManagerService.findSeasons().subscribe(
            (seasons: Array<Rest.SeasonJson>) => {
                this.navigationRouterService.activate(NavigationRouterService.ROUTE_ADMIN_MENU);
                this.seasons.set(seasons.sort(Sorting.compareSeason));
            }
        );
    }

    updateSeason(season: Rest.SeasonJson): void {
        this.router.navigate(['./chiefop/seasonmanager/update', season.id]);
    }

    updateTeamGroup(season: Rest.SeasonJson): void {
        this.router.navigate(['./chiefop/seasonmanager/updateteamgroup', season.id]);
    }

    updateMatchday(season: Rest.SeasonJson): void {
        this.router.navigate(['./chiefop/seasonmanager/updatematchday'], { queryParams: {seasonId: season.id}});
    }

    createSeason(): void {
        this.router.navigate(['./chiefop/seasonmanager/create']);
    }

    addRound(season: Rest.SeasonJson): void {
        this.router.navigate(['./chiefop/seasonmanager/addround', season.id]);
    }

}
