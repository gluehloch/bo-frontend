import * as _ from 'lodash';

import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';

import { UpdateMatchdayService } from './updatematchday.service';
import { ModalService } from './../../modal/modal.service';

import { environment } from './../../../environments/environment';
import { Betoffice } from 'src/app/betoffice-json/model/betoffice-data-model';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { AuthenticationWarningComponent } from '../../authenticationwarning/authenticationwarning.component';
import { SeasonService } from 'src/app/season/season.service';

export class Roundtable {
    seasonId: number;
    roundId: number;
    groups: Betoffice.GroupTypeModel[];
    selectedGroup?: Betoffice.GroupTypeModel;
    rounds: Betoffice.RoundModel[];
    selectedRound?: Betoffice.RoundModel;
    table: Betoffice.RoundAndTableModel;

    constructor() {
        this.seasonId = -1;
        this.roundId = -1;
        this.groups = [];
        this.rounds = [];
        this.table = new Betoffice.RoundAndTableModel();
    }
};

@Component({
    selector: 'app-seasons',
    templateUrl: './updatematchday.component.html',
    styleUrls: ['./updatematchday.component.css'],
    imports: [FormsModule, DatePipe, SpinnerComponent, AuthenticationWarningComponent],
    standalone: true,
})
export class UpdateMatchdayComponent implements OnInit {

    loading = signal(true);
    dateTimeFormat = environment.dateTimeFormat;
    roundtable: WritableSignal<Roundtable> = signal(new Roundtable());

    constructor(private router: Router,
        private route: ActivatedRoute,
        private updateMatchdayService: UpdateMatchdayService,
        private seasonService: SeasonService,
        private modalService: ModalService) {
    }

    ngOnInit() {
        this.route.queryParams.subscribe(params => {
            const seasonId = params['seasonId'];
            const roundId = params['roundId'];
            console.log('Update matchday: seasonId=' + seasonId + ', roundId=' + roundId);

            this.roundtable.update(current => ({
                ...current,
                seasonId: seasonId,
                roundId: roundId,
            }));           
            this.findGroups(seasonId);
        });
    }

    private findGroups(seasonId: number) {
        this.seasonService.findGroups(seasonId)
            .subscribe((groups: Rest.GroupTypeJson[]) => {
                this.roundtable.update(current => ({
                    ...current,
                    groups: groups,
                    selectedGroup: groups[0]
                }));
                const rt = this.roundtable();
                if (rt.seasonId && rt.selectedGroup) {
                    this.findRounds(rt.seasonId, rt.selectedGroup.id);
                }
            });
    }

    private findRounds(seasonId: number, groupId: number) {
        this.seasonService
                .findRounds(seasonId, groupId)
                .subscribe(
                    (season: Rest.SeasonJson) => {
                        if (season.rounds.length > 0) {
                            this.roundtable.update(current => ({
                                ...current,
                                rounds: season.rounds
                            }));

                            const selectRoundId = this.roundtable().roundId ? this.roundtable().roundId : season.currentRoundId;
                            if (selectRoundId) {
                                const index = _.findIndex(this.roundtable().rounds, e => { return e.id == selectRoundId });
                                if (index === -1) {
                                    // In der Gruppenphase kann es durchaus moeglich sein,
                                    // dass fuer den aktuellen Spieltag in dieser Gruppe kein Spieltag
                                    // vorgesehen ist. Mmh. Das ist jetzt bloed. Also default:
                                    this.roundtable.update(current => ({
                                        ...current,
                                        selectedRound: season.rounds[0]
                                    }));
                                } else {
                                    this.roundtable.update(current => ({
                                        ...current,
                                        selectedRound: season.rounds[index]
                                    }));
                                }
                            } else {
                                this.roundtable.update(current => ({
                                    ...current,
                                    selectedRound: season.rounds[0]
                                }));
                            }
                
                            if (this.roundtable().selectedGroup) {
                                const rt = this.roundtable();
                                if (rt.selectedRound && rt.selectedGroup) {
                                    this.findRoundAndTable(seasonId, rt.selectedRound.id, rt.selectedGroup.id);
                                }
                            } else {
                                console.info('Es fehlt eine ausgewählte Gruppe zum Abruf der Rundendaten.');
                            }
                        }
                    },
                    (error) => {
                        console.error(error);
                    }, () => {
                        this.loading.set(false);
                    }
                );
    }

    private findRoundAndTable(seasonId: number, roundId: number, groupId: number) {
        this.updateMatchdayService.findRound(seasonId, roundId, groupId)
            .subscribe((round: Rest.RoundAndTableJson) => {
                this.roundtable.update(current => ({
                        ...current,
                        table: round,
                }));
            });
    }

    // ------------------------------------------------------------------------------

    groupSelected(event: any) {
        // console.info('Selected group id: ' + event.target.value);

        const selectedGroupId = event.target.value;
        const selectedGroup = this.roundtable().groups.find(group => group.id === parseInt(selectedGroupId, 10));
        if (selectedGroup) {
            this.roundtable.update(current => ({
                ...current,
                selectedGroup: selectedGroup,
            }));
            this.findRounds(this.roundtable().seasonId, selectedGroupId);
        }
    }

    roundSelected(event: any) {
        if (this.roundtable().selectedGroup) {
            const selectedRoundId = event.target.value;
            const selectedRound = this.roundtable().rounds.find(round => round.id === parseInt(selectedRoundId, 10));
            if (selectedRound) {
                this.roundtable.update(current => ({
                    ...current,
                    selectedRound: selectedRound,
                }));
                const rt = this.roundtable();
                if (rt.selectedRound && rt.selectedGroup) {
                    this.findRoundAndTable(rt.seasonId, rt.selectedRound.id, rt.selectedGroup.id);
                }
            }
        }
    }

    last(): void {
        const selectedRoundIndex = this.roundtable()
                                  .rounds
                                  .findIndex(round => round.id == this.roundtable().selectedRound?.id);
        if (selectedRoundIndex > 0) {
            const lastRound = this.roundtable().rounds[selectedRoundIndex - 1];
            this.roundtable.update(current => ({
                ...current,
                selectedRound: lastRound,
            }));
            const rt = this.roundtable();
            if (rt.selectedRound && rt.selectedGroup) {
                this.findRoundAndTable(rt.seasonId, lastRound.id, rt.selectedGroup.id);
            }
        }
    }

    next(): void {
        const selectedRoundIndex = this.roundtable()
                                  .rounds
                                  .findIndex(round => round.id == this.roundtable().selectedRound?.id);
        if (selectedRoundIndex < this.roundtable().rounds.length - 1) {
            const nextRound = this.roundtable().rounds[selectedRoundIndex + 1];
            this.roundtable.update(current => ({
                ...current,
                selectedRound: nextRound,
            }));
            const rt = this.roundtable();
            if (rt.selectedRound && rt.selectedGroup) {
                this.findRoundAndTable(rt.seasonId, nextRound.id, rt.selectedGroup.id);
            }
        }
    }

    updateMatch(game: Rest.GameJson) {
        if (this.roundtable().selectedRound) {
            this.router.navigate(['./chiefop/seasonmanager/updatematch'],
                { queryParams: {seasonId: this.roundtable().seasonId, roundId: this.roundtable().selectedRound?.id, matchId: game.id}});
        }
    }

    updateMatchDay() {
        const rt = this.roundtable();
        if (rt.selectedGroup) {
            this.seasonService
                .updateRoundWithMatches(rt.seasonId, rt.table.roundJson, rt.selectedGroup)
                .subscribe(
                    (round: Rest.RoundAndTableJson) => {
                        this.roundtable.update(current => ({
                            ...current,
                            table: round
                        }));
                    },
                    (error) => {
                        this.modalService.open('AuthenticationWarningComponent', error.status);
                    }
                );
        }
    }

    updateOpenligaDb() {
        this.loading.set(true);
        const rt = this.roundtable();
        if (rt.selectedGroup) {
            this.updateMatchdayService
                .updateByOpenligaDb(rt.seasonId, rt.table.roundJson.id, rt.selectedGroup.id)
                .subscribe(
                    (round: Rest.RoundAndTableJson) => {
                        this.roundtable.update(current => ({
                            ...current,
                            table: round
                        }));
                    },
                    (error) => {
                        console.dir(error);
                        this.modalService.open('AuthenticationWarningComponent', error.status);
                    },
                    () => {
                        this.loading.set(false);
                    }
                );
        }
    }

    createOpenligaDb() {
        const rt = this.roundtable();
        if (rt.selectedGroup) {
            const selectedGroup = rt.selectedGroup;
            this.updateMatchdayService
                .createOrUpdateByOpenligaDb(rt.seasonId, rt.table.roundJson.id, selectedGroup.id)
                .subscribe(
                    (round: Rest.RoundAndTableJson) => {
                        this.roundtable.update(current => ({
                            ...current,
                            table: round
                        }));
                        this.findRounds(
                            rt.seasonId, selectedGroup.id
                        );
                    },
                    (error) => {
                        console.dir(error);
                        this.modalService.open('AuthenticationWarningComponent', error.status);
                    }
                );
        }
    }
}
