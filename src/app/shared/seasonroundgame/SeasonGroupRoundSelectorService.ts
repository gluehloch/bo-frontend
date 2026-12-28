import { WritableSignal } from "@angular/core";
import { Sorting } from "../../betoffice-json/model/Sorting";
import { SeasonService } from "../../season/season.service";

import { RoundtableModel } from "./RoundtableModel";

export type Processing = {
    start(): void;
    stop(): void;
}

export type GamesPreprocessor = {
    initGames(games: Rest.GameJson[]): void;
}

export class SeasonGroupRoundSelectorService {

    constructor(
        private processing: Processing,
        private seasonService: SeasonService,
        private roundtable: WritableSignal<RoundtableModel>,
        private gamesPreprocessor: GamesPreprocessor) {
    }

    findSeasons(): void {
        this.processing.start();
        this.seasonService
                .findSeasons()
                .subscribe((seasons: Rest.SeasonJson[]) => {
            const sortedSeason = seasons.sort(Sorting.compareSeason);
            this.copy(sortedSeason, this.roundtable().seasons);
            this.roundtable.update(current => ({
                ...current,
                selectedSeason: seasons[0]
            }));
            this.findGroups(seasons[0].id);
            this.processing.stop();
        });
    }

    seasonSelected(selectedSeasonId: number): void {
        const selectedSeason = this.roundtable()
                .seasons
                .find(season => season.id == selectedSeasonId);

        this.roundtable.update(current => ({
            ...current,
            selectedSeason: selectedSeason
        }));

        this.findGroups(selectedSeasonId);
    }

    findGroups(seasonId: number): void {
        this.processing.start();
        this.seasonService
                .findGroups(seasonId)
                .subscribe((groups: Rest.GroupTypeJson[]) => {

            // this.roundtable.groups.splice(0);
            const sortedGroups: Rest.GroupTypeJson[] = [];
            // groups.forEach(group => this.roundtable.groups.push(group));

            // Gruppe der Vorrunde kommen zu erst...
            groups.filter(g => g.groupTypeEnum === 'PRELIMINARY_ROUND').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'KNOCKOUT_ROUND' && g.name === 'Sechzehntelfinale').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'KNOCKOUT_ROUND' && g.name === 'Achtelfinale').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'KNOCKOUT_ROUND' && g.name === 'Viertelfinale').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'SEMI_FINAL').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'FINAL').forEach(group => sortedGroups.push(group));
            groups.filter(g => g.groupTypeEnum === 'LEAGUE').forEach(group => sortedGroups.push(group));

            if (sortedGroups.length > 0 && this.roundtable().selectedSeason) {
                this.roundtable.update(current => ({
                    ...current,
                    selectedGroup: sortedGroups[0],
                    groups: sortedGroups
                }));
                const currentRoundtable = this.roundtable();
                if (currentRoundtable.selectedSeason && currentRoundtable.selectedGroup) {
                    this.findRounds(currentRoundtable.selectedSeason.id, currentRoundtable.selectedGroup.id);
                }
            }
            this.processing.stop();
        });
    }

    groupSelected(selectedGroupId: number): void {
        const selectedGroup = this.roundtable()
                .groups
                .find(group => group.id == selectedGroupId);

        this.roundtable.update(current => ({
            ...current,
            selectedGroup: selectedGroup,
        }));
        const rt = this.roundtable();
        if (rt.selectedSeason) {
            this.findRounds(rt.selectedSeason.id, selectedGroupId);
        }
    }

    findRounds(seasonId: number, groupId: number): void {
        this.processing.start();
        this.seasonService
                .findRounds(seasonId, groupId)
                .subscribe((season: Rest.SeasonJson) => {
            this.copy(season.rounds, this.roundtable().rounds);
            if (season.rounds != null && season.rounds.length > 0) {
                const now = new Date();
                let possibleSelectedRound: Rest.RoundJson | null = null;
                season.rounds.forEach(round => {
                    const roundDate = new Date(round.dateTime);
                    if (roundDate < now) {
                        possibleSelectedRound = round;
                    }
                });

                if (possibleSelectedRound != null) {
                    this.roundtable.update(current => ({
                        ...current,
                        selectedRound: possibleSelectedRound ? possibleSelectedRound : undefined,
                    }));
                } else {
                    this.roundtable.update(current => ({
                        ...current,
                        selectedRound: season.rounds[0],
                    }));                    
                }

                const rt = this.roundtable();
                if (rt.selectedRound && rt.selectedGroup) {
                    this.findRoundAndTable(seasonId, rt.selectedRound.id, rt.selectedGroup.id);
                } else {
                    this.roundtable.update(current => ({
                        ...current,
                        table: undefined,
                    }));
                }
            } else {
                this.roundtable.update(current => ({
                    ...current,
                    table: undefined,
                }));
            }
            this.processing.stop();
        });
    }

    roundSelected(selectedRoundId: number): void {
        const selectedRound = this.roundtable()
            .rounds
            .find(round => round.id == selectedRoundId);

        this.roundtable.update(current => ({
            ...current,
            selectedRound: selectedRound,
        }));
        const rt = this.roundtable();
        if (rt.selectedSeason && rt.selectedRound && rt.selectedGroup) {
            this.findRoundAndTable(rt.selectedSeason.id, rt.selectedRound.id, rt.selectedGroup.id);
        }
    }

    findRoundAndTable(seasonId: number, roundId: number, groupId: number): void {
        this.processing.start();
        this.seasonService
                .findRound(seasonId, roundId, groupId)
                .subscribe((round: Rest.RoundAndTableJson) => {

            const sortedGames = this.sortGames(round.roundJson.games);
            round.roundJson.games = sortedGames;

            this.roundtable.update(current => ({
                ...current,
                table: round,
            }));
            this.initGames(sortedGames);
            this.processing.stop();
        });
    }

    next(): void {
        const selectedRoundIndex = this.roundtable()
            .rounds
            .findIndex(round => round.id == this.roundtable().selectedRound?.id);

        if (selectedRoundIndex < this.roundtable().rounds.length - 1) {
            const nextRound = this.roundtable().rounds[selectedRoundIndex + 1];
            this.updateSelectedRound(nextRound);
        }
    }

    last(): void {
        const selectedRoundIndex = this.roundtable()
                .rounds
                .findIndex(round => round.id == this.roundtable().selectedRound?.id);

        if (selectedRoundIndex > 0) {
            const lastRound = this.roundtable().rounds[selectedRoundIndex - 1];
            this.updateSelectedRound(lastRound);
        }
    }

    private updateSelectedRound(nextRound: Rest.RoundJson): void {
        this.roundtable.update(current => ({
            ...current,
            selectedRound: nextRound,
        }));

        const rt = this.roundtable();
        if (rt.selectedSeason && rt.selectedRound && rt.selectedGroup) {
            this.findRoundAndTable(rt.selectedSeason.id, nextRound.id, rt.selectedGroup.id);
        }
    }

    private copy<T>(source: T[], target: T[]): T[] {
        target.splice(0);
        source.forEach(el => target.push(el));
        return target;
    }

    private sortGames(games: Rest.GameJson[]): Rest.GameJson[] {
        return games.sort((g1, g2) => {
            const date1 = new Date(g1.dateTime);
            const date2 = new Date(g2.dateTime);
            return date1.getTime() - date2.getTime();
        });
    }

    private initGames(games: Rest.GameJson[]): void {
        this.gamesPreprocessor.initGames(games);    }

}
