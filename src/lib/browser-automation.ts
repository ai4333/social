import puppeteer, { Browser, Page } from 'puppeteer';
import { chatWithOllama, ChatMessage } from './ollama';

export interface FeedPost {
  id: string;
  text: string;
  author: string;
  imageUrl?: string;
  likes?: number;
  timestamp?: string;
}

export interface AIAction {
  action: 'like' | 'skip' | 'save' | 'follow' | 'comment';
  postId: string;
  reason: string;
}

export class BrowserAutomation {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private isRunning = false;
  private currentPlatform: string | null = null;
  private userGoal: string = '';
  private actionCallback?: (action: AIAction, status: string) => void;

  async openBrowser(platform: string) {
    try {
      // Launch browser with visible window
      this.browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ['--start-maximized', '--disable-blink-features=AutomationControlled'],
      });

      this.page = await this.browser.newPage();
      
      // Set user agent to avoid detection
      await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

      // Navigate to platform login page
      if (platform === 'instagram') {
        await this.page.goto('https://www.instagram.com/accounts/login/', { waitUntil: 'networkidle2' });
      } else if (platform === 'facebook') {
        await this.page.goto('https://www.facebook.com/login', { waitUntil: 'networkidle2' });
      } else if (platform === 'youtube') {
        await this.page.goto('https://www.youtube.com/', { waitUntil: 'networkidle2' });
      } else if (platform === 'x') {
        await this.page.goto('https://twitter.com/i/flow/login', { waitUntil: 'networkidle2' });
      }
    } catch (error: any) {
      throw new Error(`Failed to open browser: ${error.message}`);
    }
  }

  async start(platform: string, credentials: { username: string; password: string }, goal: string, callback?: (action: AIAction, status: string) => void) {
    this.userGoal = goal;
    this.actionCallback = callback;
    this.currentPlatform = platform;
    this.isRunning = true;

    try {
      // Browser should already be open from openBrowser()
      if (!this.browser || !this.page) {
        throw new Error('Browser not open. Please open browser first.');
      }

      if (platform === 'instagram') {
        await this.optimizeInstagram(credentials);
      } else if (platform === 'facebook') {
        await this.optimizeFacebook(credentials);
      } else if (platform === 'youtube') {
        await this.optimizeYouTube(credentials);
      } else if (platform === 'x') {
        await this.optimizeX(credentials);
      }

    } catch (error: any) {
      this.logAction({ action: 'skip', postId: 'error', reason: `Error: ${error.message}` }, 'error');
      throw error;
    }
  }

  private async optimizeInstagram(credentials: { username: string; password: string }) {
    if (!this.page) return;

    // Login
    this.logAction({ action: 'skip', postId: 'login', reason: 'Logging in to Instagram...' }, 'info');
    try {
      await this.page.waitForSelector('input[name="username"]', { timeout: 10000 });
      await this.page.type('input[name="username"]', credentials.username, { delay: 100 });
      await this.page.type('input[name="password"]', credentials.password, { delay: 100 });
      await this.page.click('button[type="submit"]');
      await this.page.waitForTimeout(5000);
    } catch (error) {
      this.logAction({ action: 'skip', postId: 'login', reason: 'Login page not found, may already be logged in' }, 'info');
    }

    // Check for login success or save info prompt
    try {
      await this.page.waitForSelector('button:has-text("Not Now")', { timeout: 3000 });
      await this.page.click('button:has-text("Not Now")');
      await this.page.waitForTimeout(2000);
    } catch {}

    // Navigate to feed
    this.logAction({ action: 'skip', postId: 'feed', reason: 'Opening feed...' }, 'info');
    await this.page.goto('https://www.instagram.com/', { waitUntil: 'networkidle2' });
    await this.page.waitForTimeout(3000);

    // Navigate to Reels tab for better content discovery
    this.logAction({ action: 'skip', postId: 'reels', reason: 'Opening Reels to find relevant content...' }, 'info');
    try {
      await this.page.goto('https://www.instagram.com/reels/', { waitUntil: 'networkidle2' });
      await this.page.waitForTimeout(3000);
    } catch {
      // If reels tab not available, stay on main feed
    }

    // Start feed optimization loop
    let processedCount = 0;
    let followedCount = 0;
    let watchedReelsCount = 0;
    const maxActions = 100; // Limit total actions

    this.logAction({ action: 'skip', postId: 'start', reason: `Starting optimization based on goal: "${this.userGoal}"` }, 'info');
    this.logAction({ action: 'skip', postId: 'strategy', reason: 'I will watch reels, follow relevant accounts, and like content that matches your interests!' }, 'info');

    while (this.isRunning && processedCount < maxActions) {
      try {
        // Check if we're on a reel
        const isReel = await this.page.evaluate(() => {
          return window.location.pathname.includes('/reel/') || document.querySelector('video') !== null;
        });

        if (isReel && watchedReelsCount < 30) {
          // Watch reel and analyze
          await this.watchAndAnalyzeReel();
          watchedReelsCount++;
          processedCount++;
          
          // Move to next reel
          await this.page.keyboard.press('ArrowRight');
          await this.page.waitForTimeout(3000); // Watch for 3 seconds
          continue;
        }

        // Scrape current visible posts/accounts
        const posts = await this.scrapeInstagramPosts();
        const accounts = await this.scrapeInstagramAccounts();
        
        if (posts.length === 0 && accounts.length === 0) {
          // Scroll to load more
          await this.page.evaluate(() => window.scrollBy(0, 1000));
          await this.page.waitForTimeout(2000);
          continue;
        }

        // Process accounts first (follow relevant ones)
        for (const account of accounts.slice(0, 5)) {
          if (!this.isRunning || followedCount >= 20) break;
          
          const shouldFollow = await this.shouldFollowAccount(account);
          if (shouldFollow) {
            await this.followAccount(account);
            followedCount++;
            processedCount++;
            await this.page.waitForTimeout(2000);
          }
        }

        // Process posts
        for (const post of posts.slice(0, 10)) {
          if (!this.isRunning) break;

          const action = await this.getAIAction(post);
          await this.executeAction(action, post);
          
          processedCount++;
          this.logAction(action, 'success');

          // Small delay between actions
          await this.page.waitForTimeout(1500);
        }

        // Scroll for more content
        await this.page.evaluate(() => window.scrollBy(0, 1000));
        await this.page.waitForTimeout(2000);

      } catch (error: any) {
        this.logAction({ action: 'skip', postId: 'error', reason: `Processing error: ${error.message}` }, 'error');
        // Continue instead of breaking
        await this.page.waitForTimeout(2000);
      }
    }

    this.logAction({ action: 'skip', postId: 'complete', reason: `Optimization complete! Watched ${watchedReelsCount} reels, followed ${followedCount} accounts, processed ${processedCount} items total.` }, 'info');
  }

  private async scrapeInstagramPosts(): Promise<FeedPost[]> {
    if (!this.page) return [];

    try {
      const posts = await this.page.evaluate(() => {
        const postElements = document.querySelectorAll('article > div > div > div > div');
        const results: FeedPost[] = [];
        
        postElements.forEach((el, idx) => {
          try {
            const textEl = el.querySelector('span');
            const text = textEl?.textContent?.trim() || '';
            const authorEl = el.querySelector('a[href*="/"]');
            const author = authorEl?.textContent?.trim() || 'unknown';
            
            if (text || author !== 'unknown') {
              results.push({
                id: `post-${idx}-${Date.now()}`,
                text: text.substring(0, 200),
                author: author,
              });
            }
          } catch {}
        });
        
        return results;
      });

      return posts.filter(p => p.text.length > 0 || p.author !== 'unknown');
    } catch {
      return [];
    }
  }

  private async watchAndAnalyzeReel() {
    if (!this.page) return;
    
    try {
      // Get reel content
      const reelData = await this.page.evaluate(() => {
        const video = document.querySelector('video');
        const textEl = document.querySelector('article span');
        const authorEl = document.querySelector('header a');
        return {
          hasVideo: !!video,
          text: textEl?.textContent?.trim() || '',
          author: authorEl?.textContent?.trim() || ''
        };
      });

      if (reelData.text || reelData.author) {
        const post: FeedPost = {
          id: `reel-${Date.now()}`,
          text: reelData.text,
          author: reelData.author
        };
        
        const action = await this.getAIAction(post);
        this.logAction({ action: 'watch', postId: post.id, reason: `Watched reel by ${post.author}: ${action.reason}` }, 'info');
        
        if (action.action === 'like') {
          await this.page.evaluate(() => {
            const likeBtn = document.querySelector('svg[aria-label="Like"]');
            if (likeBtn) (likeBtn as HTMLElement).click();
          });
        }
      }
    } catch (error) {
      // Continue watching
    }
  }

  private async scrapeInstagramAccounts(): Promise<{ id: string; username: string; bio: string }[]> {
    if (!this.page) return [];

    try {
      const accounts = await this.page.evaluate(() => {
        const accountElements = document.querySelectorAll('a[href*="/"]');
        const results: { id: string; username: string; bio: string }[] = [];
        
        accountElements.forEach((el) => {
          try {
            const href = el.getAttribute('href');
            if (href && href.startsWith('/') && href.split('/').length === 2) {
              const username = href.replace('/', '');
              if (username && !username.includes('?') && username.length > 0) {
                results.push({
                  id: username,
                  username: username,
                  bio: ''
                });
              }
            }
          } catch {}
        });
        
        return results;
      });

      // Remove duplicates
      const unique = Array.from(new Map(accounts.map(a => [a.username, a])).values());
      return unique.slice(0, 10); // Limit to 10 accounts per scrape
    } catch {
      return [];
    }
  }

  private async shouldFollowAccount(account: { username: string; bio: string }): Promise<boolean> {
    const prompt = `Based on this user goal: "${this.userGoal}"

Account username: ${account.username}
Account bio: ${account.bio || 'No bio available'}

Should I follow this account? This account should post content related to the user's goal.

Respond ONLY with JSON: {"shouldFollow": true|false, "reason": "brief explanation"}`;

    try {
      const response = await chatWithOllama('llama3.1:8b', [
        { role: 'system', content: 'You are a social media feed optimizer. Respond only with valid JSON.' },
        { role: 'user', content: prompt }
      ]);

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.shouldFollow) {
          this.logAction({ action: 'follow', postId: account.username, reason: parsed.reason || 'Relevant to goal' }, 'info');
          return true;
        }
      }
    } catch (error) {
      console.error('AI follow decision error:', error);
    }
    return false;
  }

  private async followAccount(account: { username: string; bio: string }) {
    if (!this.page) return;

    try {
      // Try to find and click follow button
      await this.page.evaluate(() => {
        const followButtons = document.querySelectorAll('button:has-text("Follow"), button[textContent*="Follow"]');
        if (followButtons.length > 0) {
          (followButtons[0] as HTMLElement).click();
        }
      });
    } catch (error) {
      console.error('Follow action error:', error);
    }
  }

  private async getAIAction(post: FeedPost): Promise<AIAction> {
    const prompt = `You are optimizing a social media feed based on this user goal: "${this.userGoal}"

Post content:
- Author: ${post.author}
- Text: ${post.text.substring(0, 300)}

Based on the user's goal, decide what action to take:
- "like" if the post aligns with the goal (user would find it valuable)
- "skip" if it doesn't align or is irrelevant/negative
- "save" if it's highly valuable educational content related to the goal
- "follow" if the author consistently posts content aligned with the goal

The user wants to see content about: ${this.userGoal}

Respond ONLY with a JSON object in this exact format:
{"action": "like|skip|save|follow", "reason": "brief explanation"}`;

    try {
      const response = await chatWithOllama('llama3.1:8b', [
        { role: 'system', content: 'You are a social media feed optimizer. Respond only with valid JSON.' },
        { role: 'user', content: prompt }
      ]);

      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          action: parsed.action || 'skip',
          postId: post.id,
          reason: parsed.reason || 'No reason provided'
        };
      }
    } catch (error) {
      console.error('AI action error:', error);
    }

    return {
      action: 'skip',
      postId: post.id,
      reason: 'AI analysis failed, skipping for safety'
    };
  }

  private async executeAction(action: AIAction, post: FeedPost) {
    if (!this.page) return;

    try {
      // Find the post element and perform action
      if (action.action === 'like') {
        // Try to find and click like button
        await this.page.evaluate(() => {
          const likeButtons = document.querySelectorAll('svg[aria-label="Like"]');
          if (likeButtons.length > 0) {
            (likeButtons[0] as HTMLElement).click();
          }
        });
      } else if (action.action === 'save') {
        await this.page.evaluate(() => {
          const saveButtons = document.querySelectorAll('svg[aria-label="Save"]');
          if (saveButtons.length > 0) {
            (saveButtons[0] as HTMLElement).click();
          }
        });
      }
      // Skip and follow actions are logged but not executed automatically for safety
    } catch (error) {
      console.error('Action execution error:', error);
    }
  }

  private logAction(action: AIAction, status: string) {
    if (this.actionCallback) {
      this.actionCallback(action, status);
    }
  }

  async stop() {
    this.isRunning = false;
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    this.page = null;
  }

  private async optimizeFacebook(credentials: { username: string; password: string }) {
    // Placeholder for Facebook optimization
    this.logAction({ action: 'skip', postId: 'init', reason: 'Facebook optimization coming soon...' }, 'info');
  }

  private async optimizeYouTube(credentials: { username: string; password: string }) {
    // Placeholder for YouTube optimization
    this.logAction({ action: 'skip', postId: 'init', reason: 'YouTube optimization coming soon...' }, 'info');
  }

  private async optimizeX(credentials: { username: string; password: string }) {
    // Placeholder for X/Twitter optimization
    this.logAction({ action: 'skip', postId: 'init', reason: 'X/Twitter optimization coming soon...' }, 'info');
  }
}

