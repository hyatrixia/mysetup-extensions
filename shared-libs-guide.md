# Shared Libraries Guide

> How to build, consume, and maintain the shared libs in `libs/`.

---

## How libs work (quick recap)

Libs are plain TypeScript source — not npm packages, not built separately. When `ng build meetings` runs, esbuild follows the `@myorg/*` path aliases in `tsconfig.base.json` and compiles the lib source directly into the app's output bundle.

```
@myorg/api  →  libs/api/src/index.ts  →  compiled into dist/meetings/
```

No `npm link`, no registry, no version number. The lib you get is always the source at the current commit of your release branch.

---

## The ApiService pattern

All HTTP calls go through `ApiService` from `@myorg/api`. Feature services inject `ApiService` — never `HttpClient` directly.

```typescript
// libs/api/src/lib/api.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface QueryParams {
  [key: string]: string | number | boolean | string[] | number[] | null | undefined;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.http.get<T>(path, { params: this.buildParams(params) });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(path, body);
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(path, body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(path, body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(path);
  }

  private buildParams(params?: QueryParams): HttpParams {
    let httpParams = new HttpParams();
    if (!params) return httpParams;
    for (const [key, value] of Object.entries(params)) {
      if (value == null) continue;
      if (Array.isArray(value)) {
        value.forEach(v => (httpParams = httpParams.append(key, String(v))));
      } else {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }
}
```

```typescript
// libs/api/src/index.ts
export { ApiService, QueryParams } from './lib/api.service';
```

---

## Feature service pattern

```typescript
// projects/meetings/src/app/services/meetings.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, QueryParams } from '@myorg/api';
import { Meeting, MeetingListResponse } from '@myorg/shared-models';

@Injectable({ providedIn: 'root' })
export class MeetingsService {
  private readonly api = inject(ApiService);

  getMeetings(params?: QueryParams): Observable<MeetingListResponse> {
    return this.api.get<MeetingListResponse>('/api/meetings', params);
  }

  getMeeting(id: string): Observable<Meeting> {
    return this.api.get<Meeting>(`/api/meetings/${id}`);
  }

  createMeeting(meeting: Partial<Meeting>): Observable<Meeting> {
    return this.api.post<Meeting>('/api/meetings', meeting);
  }

  updateMeeting(id: string, meeting: Partial<Meeting>): Observable<Meeting> {
    return this.api.put<Meeting>(`/api/meetings/${id}`, meeting);
  }

  deleteMeeting(id: string): Observable<void> {
    return this.api.delete<void>(`/api/meetings/${id}`);
  }
}
```

---

## Shared models

```typescript
// libs/shared-models/src/lib/base-event.model.ts
export interface BaseEvent {
  id:          string;
  title:       string;
  description: string;
  status:      EventStatus;
  ownerId:     string;
  createdAt:   string;
  updatedAt:   string;
}

export type EventStatus = 'DRAFT' | 'SUBMITTED' | 'IN_REVIEW' | 'APPROVED' | 'CANCELLED';
```

```typescript
// libs/shared-models/src/lib/meeting.model.ts
import { BaseEvent } from './base-event.model';

export interface Meeting extends BaseEvent {
  scheduledDate:   string;
  location:        string;
  attendeeCount:   number;
  reviewerIds:     string[];
  approverIds:     string[];
}

export interface MeetingListResponse {
  content:       Meeting[];
  totalElements: number;
  totalPages:    number;
  page:          number;
  size:          number;
}
```

```typescript
// libs/shared-models/src/index.ts
export * from './lib/base-event.model';
export * from './lib/meeting.model';
```

---

## Entitlements library

```typescript
// libs/entitlements/src/lib/entitlements.service.ts
import { Injectable, inject, signal, computed } from '@angular/core';
import { ApiService } from '@myorg/api';
import { toSignal } from '@angular/core/rxjs-interop';

export type Persona = 'EVENT_OWNER' | 'REVIEWER' | 'APPROVER' | 'EVENT_MANAGER';

export interface UserEntitlements {
  userId:        string;
  globalRoles:   Persona[];
  eventRoles:    Record<string, Persona[]>;  // eventId → roles
}

@Injectable({ providedIn: 'root' })
export class EntitlementsService {
  private readonly api = inject(ApiService);

  private readonly entitlements = toSignal(
    this.api.get<UserEntitlements>('/api/entitlements/me'),
    { initialValue: null }
  );

  hasRoleForEvent(eventId: string, role: Persona): boolean {
    const ent = this.entitlements();
    if (!ent) return false;
    return ent.eventRoles[eventId]?.includes(role) ?? false;
  }

  isEventManager(): boolean {
    return this.entitlements()?.globalRoles.includes('EVENT_MANAGER') ?? false;
  }

  canEditEvent(eventId: string): boolean {
    return this.hasRoleForEvent(eventId, 'EVENT_OWNER') || this.isEventManager();
  }
}
```

---

## Using entitlements in components

```typescript
// In any remote component
import { Component, input, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { EntitlementsService } from '@myorg/entitlements';

@Component({
  selector: 'app-meeting-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <h1>{{ meeting().title }}</h1>
      @if (canEdit()) {
        <button (click)="edit()">Edit</button>
      }
      @if (isEventManager()) {
        <button (click)="reassign()">Reassign</button>
      }
    </div>
  `,
})
export class MeetingDetailComponent {
  readonly meeting = input.required<Meeting>();
  private readonly ent = inject(EntitlementsService);

  readonly canEdit   = computed(() => this.ent.canEditEvent(this.meeting().id));
  readonly isEventManager = computed(() => this.ent.isEventManager());
}
```

---

## Consuming a lib in a standalone component

```typescript
// projects/meetings/src/app/meetings-list.component.ts
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe }         from '@angular/common';
import { RouterLink }        from '@angular/router';
import { toSignal }          from '@angular/core/rxjs-interop';
import { MeetingsService }   from './services/meetings.service';
import { HasRoleDirective }  from '@myorg/entitlements';

@Component({
  selector: 'app-meetings-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, HasRoleDirective],
  template: `
    @if (meetings(); as list) {
      @for (m of list.content; track m.id) {
        <a [routerLink]="[m.id]">{{ m.title }}</a>
      }
    }
    <button *hasRole="'EVENT_OWNER'" routerLink="new">New Meeting</button>
  `,
})
export class MeetingsListComponent {
  private readonly svc = inject(MeetingsService);
  readonly meetings = toSignal(this.svc.getMeetings());
}
```

---

## Lib checklist

When creating a new lib:

- [ ] Create `libs/<name>/src/index.ts` (public API barrel)
- [ ] Add path alias to `tsconfig.base.json`
- [ ] Only export what consumers need from `index.ts`
- [ ] Zero dependencies on any `projects/*` folder
- [ ] No state that persists between calls (libs are re-instantiated per remote)
- [ ] Add spec files alongside source (`*.spec.ts`)
- [ ] Announce breaking changes before merging to main

---

## Lib propagation

Libs live on `main`. The pipeline does **not** auto-merge main into release branches. Developers are responsible for ensuring their release branch has the lib version they intend to ship.

```bash
# When you need lib changes from main in your release branch:
git checkout release/meetings
git merge main     # or cherry-pick specific lib commits
npm run build:meetings   # verify it builds
git push
```
