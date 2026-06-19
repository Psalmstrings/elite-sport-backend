import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Competition } from '../models/Competition';
import { Match } from '../models/Match';
import { Standing } from '../models/Standing';
import { News } from '../models/News';
import { logActivity } from './logger';

export const runSeed = async () => {
  try {
    // Check if seeding is already complete
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Seed: Database already populated. Skipping database seeding.');
      return;
    }

    console.log('Seed: Starting database initialization...');

    // Hash passwords
    const adminPassword = await bcrypt.hash('Admin@1234', 10);
    const editorPassword = await bcrypt.hash('Editor@1234', 10);

    // 1. Seed Users
    const adminUser = await User.create({
      _id: 'user_admin_9999777',
      name: 'Elite Sport Admin',
      email: 'admin@elitesport.ng',
      password: adminPassword,
      role: 'admin',
      isActive: true,
      lastLogin: null
    });

    const editorUser = await User.create({
      _id: 'user_editor_8888666',
      name: 'Main Editor Nigeria',
      email: 'editor@elitesport.ng',
      password: editorPassword,
      role: 'editor',
      isActive: true,
      lastLogin: null
    });

    console.log('Seed: Users successfully registered.');

    // 2. Seed Competitions
    const npfl = await Competition.create({
      _id: 'comp_npfl_111',
      name: 'NPFL 2024/25',
      type: 'league',
      country: 'Nigeria',
      season: '2024/25',
      logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150', // placeholder logo
      isActive: true,
      createdBy: adminUser._id
    });

    const wcq = await Competition.create({
      _id: 'comp_wcq_222',
      name: 'Super Eagles - WC Qualifiers',
      type: 'international',
      country: 'Nigeria',
      season: '2026',
      logo: 'https://images.unsplash.com/photo-1540747737956-378724044453?w=150',
      isActive: true,
      createdBy: adminUser._id
    });

    const chan = await Competition.create({
      _id: 'comp_chan_333',
      name: 'CHAN Qualifiers',
      type: 'cup',
      country: 'Nigeria',
      season: '2025',
      logo: 'https://images.unsplash.com/photo-1518063319789-7217e6706b04?w=150',
      isActive: true,
      createdBy: adminUser._id
    });

    console.log('Seed: Competitions seeded.');

    // 3. Seed Standings for NPFL Top 5
    await Standing.create({
      _id: 'standing_npfl_111',
      competition: npfl._id,
      season: '2024/25',
      entries: [
        {
          position: 1,
          team: 'Remo Stars',
          played: 12,
          won: 8,
          drawn: 2,
          lost: 2,
          goalsFor: 18,
          goalsAgainst: 8,
          points: 26
        },
        {
          position: 2,
          team: 'Rivers United',
          played: 12,
          won: 7,
          drawn: 3,
          lost: 2,
          goalsFor: 14,
          goalsAgainst: 6,
          points: 24
        },
        {
          position: 3,
          team: 'Enyimba FC',
          played: 12,
          won: 6,
          drawn: 4,
          lost: 2,
          goalsFor: 16,
          goalsAgainst: 10,
          points: 22
        },
        {
          position: 4,
          team: 'Kano Pillars',
          played: 12,
          won: 5,
          drawn: 3,
          lost: 4,
          goalsFor: 15,
          goalsAgainst: 13,
          points: 18
        },
        {
          position: 5,
          team: 'Plateau United',
          played: 12,
          won: 5,
          drawn: 2,
          lost: 5,
          goalsFor: 12,
          goalsAgainst: 11,
          points: 17
        }
      ],
      updatedBy: adminUser._id
    });

    console.log('Seed: NPFL League Standings seeded.');

    // 4. Seed Matches (5 fixtures)
    // Match 1: Remo Stars vs Rivers United (Live)
    await Match.create({
      _id: 'match_001',
      competition: npfl._id,
      homeTeam: {
        name: 'Remo Stars',
        badge: '⚽',
        score: 1
      },
      awayTeam: {
        name: 'Rivers United',
        badge: '🔥',
        score: 0
      },
      status: 'live',
      matchDate: new Date().toISOString(),
      venue: 'Remo Stars Stadium, Shagamu',
      minute: 65,
      label: 'NPFL Derby Clash',
      isFeatured: true,
      createdBy: editorUser._id
    });

    // Match 2: Enyimba FC vs Kano Pillars (Scheduled)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await Match.create({
      _id: 'match_002',
      competition: npfl._id,
      homeTeam: {
        name: 'Enyimba FC',
        badge: '🐘',
        score: null
      },
      awayTeam: {
        name: 'Kano Pillars',
        badge: '⭐',
        score: null
      },
      status: 'scheduled',
      matchDate: tomorrow.toISOString(),
      venue: 'Enyimba International Stadium, Aba',
      minute: 0,
      label: 'Super Sunday Rivalry',
      isFeatured: false,
      createdBy: editorUser._id
    });

    // Match 3: Nigeria vs South Africa (WCQ Scheduled)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 4);
    await Match.create({
      _id: 'match_003',
      competition: wcq._id,
      homeTeam: {
        name: 'Nigeria',
        badge: '🇳🇬',
        score: null
      },
      awayTeam: {
        name: 'South Africa',
        badge: '🇿🇦',
        score: null
      },
      status: 'scheduled',
      matchDate: nextWeek.toISOString(),
      venue: 'Godswill Akpabio Stadium, Uyo',
      minute: 0,
      label: 'AFCON Rematch',
      isFeatured: false,
      createdBy: editorUser._id
    });

    // Match 4: Rangers International vs Shooting Stars (Full Time)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await Match.create({
      _id: 'match_004',
      competition: npfl._id,
      homeTeam: {
        name: 'Enugu Rangers',
        badge: '🏹',
        score: 2
      },
      awayTeam: {
        name: 'Shooting Stars',
        badge: '💫',
        score: 2
      },
      status: 'fulltime',
      matchDate: yesterday.toISOString(),
      venue: 'Nnamdi Azikiwe Stadium, Enugu',
      minute: 90,
      label: 'Traditional Derby',
      isFeatured: false,
      createdBy: editorUser._id
    });

    // Match 5: Benin vs Nigeria (WCQ Scheduled)
    const nextWeekLater = new Date();
    nextWeekLater.setDate(nextWeekLater.getDate() + 6);
    await Match.create({
      _id: 'match_005',
      competition: wcq._id,
      homeTeam: {
        name: 'Benin',
        badge: '🇧🇯',
        score: null
      },
      awayTeam: {
        name: 'Nigeria',
        badge: '🇳🇬',
        score: null
      },
      status: 'scheduled',
      matchDate: nextWeekLater.toISOString(),
      venue: "Stade de l'Amitié, Cotonou",
      minute: 0,
      label: 'World Cup Qualifier Row',
      isFeatured: false,
      createdBy: editorUser._id
    });

    console.log('Seed: Matches seeded.');

    // 5. Seed News Articles
    // News 1: Osimhen Returns
    await News.create({
      _id: 'news_001',
      title: 'Victor Osimhen Returns to Training Ahead of Uyo World Cup Qualifiers',
      slug: 'victor-osimhen-returns-to-training-ahead-of-uyo-world-cup-qualifiers',
      category: 'super-eagles',
      summary: 'The reigning African Footballer of the Year has resumed full training sessions with the Super Eagles squad, boosting confidence ahead of the crunch fixture.',
      body: `### Super Eagles camp receives huge boost as Osimhen clears clinical fitness test.
      
In what will come as stellar news across Lagos and Abuja, Galatasaray star goalscorer **Victor Osimhen** has finally returned to full tactical team drill sessions at the Godswill Akpabio Stadium in Uyo today.
      
Osimhen had sparked fitness alarms last week following a minor hamstring complaint, but head trainer **Finidi George** confirmed the marksman was 100% cleared to lead the transition line against South Africa.

"Victor is an absolute warhorse," Finidi George commented in exclusive briefings. "His combativeness and goal-scoring instincts are central to our African domination plan. Having him fully energized changes the dynamic."`,
      image: 'https://images.unsplash.com/photo-1518063319789-7217e6706b04?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: editorUser._id,
      tags: ['Osimhen', 'Super Eagles', 'WCQ', 'Injury Update'],
      views: 142
    });

    // News 2: Remo Stars Edge
    await News.create({
      _id: 'news_002',
      title: 'NPFL Title Race Heats Up as Remo Stars Edge Rivers United in Shagamu El-Clasico',
      slug: 'npfl-title-race-heats-up-as-remo-stars-edge-rivers-united-in-shagamu-el-clasico',
      category: 'npfl',
      summary: 'Sodiq Ismail’s pinpoint second-half free kick was enough to push the Sky Blue Stars two points clear at the absolute zenith of the NPFL standing database logs.',
      body: `### Remo Stars take command of the NPFL landscape after a vintage Shagamu display.
      
It was a festive carnival in Shagamu as **Remo Stars** consolidated their top-of-the-table status. The Sky Blue Stars defeated traditional title rivals Rivers United by a single solitary goal in front of 12,000 electric fans.
      
The breakthrough emerged in the 65th minute through defensive talisman **Sodiq Ismail**, who fired a magnificent dipping set-piece into the top corner. Rivers United responded with intense pressure, but Remo Stars goalkeeper was in impenetrable form.`,
      image: 'https://images.unsplash.com/photo-1540747737956-378724044453?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: editorUser._id,
      tags: ['Remo Stars', 'Rivers United', 'NPFL', 'Sodiq Ismail'],
      views: 95
    });

    // News 3: Enyimba Star
    await News.create({
      _id: 'news_003',
      title: 'Transfer Gist: Enyimba Midfielder Star Linked with 1.5M Euro Belgian League Move',
      slug: 'transfer-gist-enyimba-midfielder-star-linked-with-1-5m-euro-belgian-league-move',
      category: 'transfer',
      summary: 'Sources close to Enyimba FC reveal Belgian First Division outfit Royal Antwerp are preparing a structured bid before the upcoming summer registration window.',
      body: `### Major European scouting alert inside the NPFL!

Enyimba FC’s midfield maestro is currently the topic of prime conversation in Brussels. Scouts from Belgian giants **Royal Antwerp** have reportedly completed comprehensive analytical tracking on the 20-year-old talent.

According to camp insiders in Aba, Antwerp is drafting a formal transfer bid worth a guaranteed **1.5 million Euros** with additional performance-based add-ons. 

Enyimba chairman **Kanu Nwankwo** remains coy on the speculation, but associates hint the People’s Elephant will not block their prize midfielder from achieving his European dream.`,
      image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: editorUser._id,
      tags: ['Enyimba', 'Antwerp', 'Transfer News', 'Kanu Nwankwo'],
      views: 231
    });

    console.log('Seed: News articles seeded.');

    // 6. Log activity
    await logActivity({
      user: adminUser._id,
      action: 'SEED_DATABASE',
      targetModel: 'User',
      targetId: adminUser._id,
      details: 'System db seeded successfully with default Nigerian sports datasets',
      ip: '127.0.0.1'
    });

    console.log('Seed: Database seeded and initialized successfully!');
  } catch (error) {
    console.error('Seed error: Failed to seed the local sport databases:', error);
  }
};
