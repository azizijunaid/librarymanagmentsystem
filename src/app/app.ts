import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AsyncPipe, NgIf } from '@angular/common';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';
import { User } from './models/user.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AsyncPipe, NgIf],
  styleUrl: './app.scss',
  template: `
    <div class="min-h-screen bg-gray-50">
      <!-- Header -->
      <header class="bg-indigo-600 text-white shadow-md">
        <div class="container mx-auto px-4 py-4 flex justify-between items-center">
          <a routerLink="/books" class="text-xl font-bold hover:opacity-90">Library Management System</a>
          <nav aria-label="Main navigation">
            <ul class="flex items-center space-x-6 text-sm font-medium">
              <ng-container *ngIf="currentUser$ | async as user; else guestNav">
                <li>
                  <a routerLink="/books" routerLinkActive="underline" class="hover:underline">Browse Books</a>
                </li>
                <li *ngIf="user.role === 'borrower'">
                  <a routerLink="/borrower" routerLinkActive="underline" class="hover:underline">My Borrowed Books</a>
                </li>
                <li *ngIf="user.role === 'librarian'">
                  <a routerLink="/librarian" routerLinkActive="underline" class="hover:underline">Manage Library</a>
                </li>
                <li class="border-l border-indigo-400 pl-6 flex items-center gap-2">
                  <span class="text-indigo-200 hidden sm:inline">{{ user.fullName }}</span>
                  <button
                    (click)="logout()"
                    aria-label="Logout"
                    class="bg-white text-indigo-600 hover:bg-indigo-50 font-semibold px-3 py-1 rounded text-sm transition-colors">
                    Logout
                  </button>
                </li>
              </ng-container>
              <ng-template #guestNav>
                <li>
                  <a routerLink="/auth/login" routerLinkActive="underline" class="hover:underline">Login</a>
                </li>
                <li>
                  <a routerLink="/auth/signup" routerLinkActive="underline" class="hover:underline">Sign Up</a>
                </li>
              </ng-template>
            </ul>
          </nav>
        </div>
      </header>

      <!-- Main Content -->
      <main class="container mx-auto px-4 py-8">
        <router-outlet></router-outlet>
      </main>

      <!-- Footer -->
      <footer class="bg-gray-800 text-white py-6 mt-8">
        <div class="container mx-auto px-4 text-center">
          <p>&copy; 2026 Library Management System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  `
})
export class App {
  currentUser$: Observable<User | null>;

  constructor(private authService: AuthService, private router: Router) {
    this.currentUser$ = this.authService.currentUser$;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
