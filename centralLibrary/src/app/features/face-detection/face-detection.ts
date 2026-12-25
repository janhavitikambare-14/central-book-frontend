
import { Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-face-detection',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './face-detection.html',
  styleUrls: ['./face-detection.css']
})
export class FaceDetection implements OnDestroy {
  @ViewChild('videoElement') videoElement?: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement?: ElementRef<HTMLCanvasElement>;

  cameraActive = false;
  captured = false;
  loading = false;
  message = 'Start your camera to continue.';
  photoPreview = '';
  private stream?: MediaStream;

  constructor(private router: Router) {}

  async startCamera(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false
      });

      this.cameraActive = true;
      this.captured = false;
      this.photoPreview = '';
      this.message = 'Camera started. Position your face inside the frame.';

      setTimeout(() => {
        if (this.videoElement?.nativeElement && this.stream) {
          this.videoElement.nativeElement.srcObject = this.stream;
        }
      });
    } catch {
      this.message = 'Camera permission denied or camera is unavailable. Please allow camera access.';
    }
  }

  capturePhoto(): void {
    const video = this.videoElement?.nativeElement;
    const canvas = this.canvasElement?.nativeElement;

    if (!video || !canvas || !this.cameraActive) {
      this.message = 'Please start the camera first.';
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');

    if (!context) {
      this.message = 'Unable to capture image.';
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    this.photoPreview = canvas.toDataURL('image/png');
    this.captured = true;
    this.message = 'Photo captured successfully. This is a frontend demonstration only.';
    this.stopCamera();
  }

  retakePhoto(): void {
    this.captured = false;
    this.photoPreview = '';
    this.startCamera();
  }

  continueToDashboard(): void {
    if (!this.captured) {
      this.message = 'Please capture your photo first.';
      return;
    }

    this.loading = true;
    this.message = 'Photo verification demonstration completed.';

    setTimeout(() => {
      this.router.navigate(['/student/dashboard']);
    }, 1000);
  }

  stopCamera(): void {
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = undefined;
    this.cameraActive = false;
  }

  goToDashboard(): void {
    this.stopCamera();
    this.router.navigate(['/student/dashboard']);
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }
}
