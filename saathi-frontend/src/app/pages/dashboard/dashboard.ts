import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { MatchedScheme, WelfareScheme } from '../../services/welfare-scheme';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  voiceLanguage = 'hi-IN';
  typedQuery = '';

  readonly voiceText = signal('');
  readonly voiceReply = signal('');
  readonly voiceDisclaimer = signal('');
  readonly matchedSchemes = signal<MatchedScheme[]>([]);
  readonly suggestedRoute = signal('/welfare');
  readonly isListening = signal(false);
  readonly askingAssistant = signal(false);
  readonly voiceError = signal('');

  readonly quickPrompts = [
    { label: 'School & College Help', query: 'education scholarship for children' },
    { label: 'Hospital & Medical', query: 'medical hospital help ECHS' },
    { label: 'Pension Help', query: 'pension SPARSH support' },
    { label: 'Emergency Numbers', query: 'emergency ambulance helpline' }
  ];

  private recognition: any;

  constructor(
    public authService: AuthService,
    private welfareService: WelfareScheme,
    private router: Router
  ) {}

  logout(): void {
    this.stopListening();
    window.speechSynthesis?.cancel();
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }

  askPrompt(query: string): void {
    this.typedQuery = query;
    this.submitQuery();
  }

  submitQuery(): void {
    const query = this.typedQuery.trim();
    if (!query) {
      this.voiceError.set('Please type or speak your question first.');
      return;
    }

    this.voiceError.set('');
    this.voiceText.set(query);
    this.queryAssistantBackend(query);
  }

  startListening(): void {
    const browser = window as any;
    const SpeechRecognition =
      browser.SpeechRecognition || browser.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      this.voiceError.set(
        'Voice mic works in Google Chrome. You can still type your question below.'
      );
      return;
    }

    this.voiceError.set('');
    this.voiceText.set('');
    this.voiceReply.set('');
    this.matchedSchemes.set([]);

    this.recognition = new SpeechRecognition();
    this.recognition.lang = this.voiceLanguage;
    this.recognition.continuous = false;
    this.recognition.interimResults = false;

    this.recognition.onstart = () => {
      this.isListening.set(true);
    };

    this.recognition.onresult = (event: any) => {
      const spoken = event.results[0][0].transcript;
      this.voiceText.set(spoken);
      this.typedQuery = spoken;
      this.queryAssistantBackend(spoken);
    };

    this.recognition.onerror = () => {
      this.voiceError.set(
        'Could not hear the mic. Please allow mic access or type your question below.'
      );
      this.isListening.set(false);
    };

    this.recognition.onend = () => {
      this.isListening.set(false);
    };

    try {
      this.recognition.start();
    } catch {
      this.voiceError.set('Could not start the mic. Please type your question instead.');
      this.isListening.set(false);
    }
  }

  stopListening(): void {
    if (this.recognition && this.isListening()) {
      this.recognition.stop();
    }
  }

  private queryAssistantBackend(question: string): void {
    this.askingAssistant.set(true);

    this.welfareService.recommendBenefits(question, this.voiceLanguage).subscribe({
      next: (res) => {
        this.voiceReply.set(res.answer);
        this.voiceDisclaimer.set(res.disclaimer);
        this.matchedSchemes.set(res.matchedSchemes ?? []);
        this.suggestedRoute.set(res.suggestedRoute || '/welfare');
        this.askingAssistant.set(false);
      },
      error: () => {
        this.voiceReply.set(this.getOfflineFallbackReply(question));
        this.voiceDisclaimer.set(
          'Note: Please check the official website before filling out any form.'
        );
        this.matchedSchemes.set([]);
        this.askingAssistant.set(false);
      }
    });
  }

  getOfflineFallbackReply(question: string): string {
    const text = question.toLowerCase();
    const isHindi = this.voiceLanguage === 'hi-IN';

    if (
      text.includes('scheme') ||
      text.includes('yojana') ||
      text.includes('योजना') ||
      text.includes('स्कीम') ||
      text.includes('वेलफेयर') ||
      text.includes('education') ||
      text.includes('scholarship')
    ) {
      return isHindi
        ? 'आप Welfare Schemes पेज पर पढ़ाई, इलाज और परिवार मदद की सभी योजनाएं आसान शब्दों में देख सकते हैं।'
        : 'Open the Welfare Schemes page to see simple details about school fees, hospital help, and family support.';
    }

    if (
      text.includes('emergency') ||
      text.includes('ambulance') ||
      text.includes('112') ||
      text.includes('आपातकाल') ||
      text.includes('इमरजेंसी')
    ) {
      return isHindi
        ? 'किसी भी इमरजेंसी में तुरंत 112 पर कॉल करें। एम्बुलेंस के लिए 108 पर कॉल कर सकते हैं।'
        : 'In an emergency, call 112 right away. Call 108 for an ambulance.';
    }

    if (text.includes('request') || text.includes('support') || text.includes('अनुरोध')) {
      return isHindi
        ? 'आप Request Tracking पेज पर जाकर अपनी मदद की रिक्वेस्ट भेज सकते हैं और उसका स्टेटस देख सकते हैं।'
        : 'Go to Request Tracking to send your help request and check its status.';
    }

    return isHindi
      ? 'नमस्ते! बताइए आपको क्या मदद चाहिए — पढ़ाई, अस्पताल, पेंशन, या इमरजेंसी नंबर?'
      : 'Hello! Tell me what help you need — school fees, hospital care, pension, or emergency numbers.';
  }

  speakReply(): void {
    const reply = this.voiceReply();
    if (!reply) return;

    if (!('speechSynthesis' in window)) {
      this.voiceError.set('Audio playback is not supported in this browser.');
      return;
    }

    const speech = new SpeechSynthesisUtterance(reply);
    speech.lang = this.voiceLanguage;
    speech.rate = 0.92;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  }
}
