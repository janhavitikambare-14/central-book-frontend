
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink
  ],
  templateUrl: './home.html',
  styleUrl: './home.css'
})

export class HomeComponent {

  menuOpen: boolean = false;

  currentYear: number = new Date().getFullYear();

  // Toggle mobile navigation
  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  // Close navigation after clicking a link
  closeMenu(): void {
    this.menuOpen = false;
  }

}
