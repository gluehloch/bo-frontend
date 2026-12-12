import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';

import { Observable } from 'rxjs';

import { BetofficeService } from '../../betoffice.service';
import { SessionService } from 'src/app/session/session.service';

@Injectable()
export class CommunityAdminService extends BetofficeService {

    constructor(http: HttpClient, sessionService: SessionService) {
        super(http, sessionService);
    }

    /*
    findCommunities() : Observable<Rest.Page<Rest.CommunityJson>> {
        return this.http.get<Array<Rest.Page>>(this.adminUrl + 'season',  {headers: this.createHeader()});
    */

    findCommunities(pageParam: Rest.PageParam): Observable<Rest.Page<Rest.CommunityJson>> {
        /*
        const params = new HttpParams({fromString: JSON.stringify({pageParam: pageParam})});
        return this.http.get<Rest.Page<Rest.CommunityJson>>(
            this.communityAdminUrl + 'communities', {params: params, headers: this.createHeader()});
        */
        const validUriParam = 'pageParam=' + encodeURIComponent(JSON.stringify(pageParam));
        return this.http.get<Rest.Page<Rest.CommunityJson>>(
            this.communityAdminUrl + 'communities?' + validUriParam);
    }

    findCommunity(communityShortName: string): Observable<Rest.CommunityJson> {
        return this.http.get<Rest.CommunityJson>(
            this.communityAdminUrl + 'community/' + encodeURIComponent(communityShortName));
    }

    findParties(seasonId: number): Observable<Array<Rest.SeasonMemberJson>> {
        return this.http.get<Array<Rest.SeasonMemberJson>>(this.adminUrl + 'season/' + seasonId + '/user');
    }

    findPotentialParties(seasonId: number): Observable<Array<Rest.SeasonMemberJson>> {
        return this.http.get<Array<Rest.SeasonMemberJson>>(
            this.adminUrl + 'season/' + seasonId + '/potentialuser');
    }

    unused_dddUser(seasonId: number, members: Array<Rest.SeasonMemberJson>): Observable<Array<Rest.SeasonMemberJson>> {
        return this.http.post<Array<Rest.SeasonMemberJson>>(
            this.adminUrl + 'season/' + seasonId + '/user/add', members);
    }

    unused_removeUser(seasonId: number, members: Array<Rest.SeasonMemberJson>): Observable<Array<Rest.SeasonMemberJson>> {
        return this.http.post<Array<Rest.SeasonMemberJson>>(
            this.adminUrl + 'season/' + seasonId + '/user/remove', members);
    }

}
