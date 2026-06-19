const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

async function seedData() {
  console.log('Seed-JS: Starting manual file-system database seed...');

  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // 1. Password Hashes
  const salt = bcrypt.genSaltSync(10);
  const adminPassword = bcrypt.hashSync('Admin@1234', salt);
  const editorPassword = bcrypt.hashSync('Editor@1234', salt);

  // 2. Users
  const users = [
    {
      _id: 'user_admin_9999777',
      name: 'Elite Sport Admin',
      email: 'admin@elitesport.ng',
      password: adminPassword,
      role: 'admin',
      isActive: true,
      lastLogin: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'user_editor_8888666',
      name: 'Main Editor Nigeria',
      email: 'editor@elitesport.ng',
      password: editorPassword,
      role: 'editor',
      isActive: true,
      lastLogin: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'User.json'), JSON.stringify(users, null, 2), 'utf-8');
  console.log('✔ User collection initialized.');

  // 3. Competitions
  const competitions = [
    {
      _id: 'comp_npfl_111',
      name: 'NPFL 2024/25',
      type: 'league',
      country: 'Nigeria',
      season: '2024/25',
      logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150',
      isActive: true,
      createdBy: 'user_admin_9999777',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'comp_wcq_222',
      name: 'Super Eagles - WC Qualifiers',
      type: 'international',
      country: 'Nigeria',
      season: '2026',
      logo: 'https://images.unsplash.com/photo-1540747737956-378724044453?w=150',
      isActive: true,
      createdBy: 'user_admin_9999777',
      createdAt: new Date().toISOString()
    },
    {
      _id: 'comp_chan_333',
      name: 'CHAN Qualifiers',
      type: 'cup',
      country: 'Nigeria',
      season: '2025',
      logo: 'https://images.unsplash.com/photo-1518063319789-7217e6706b04?w=150',
      isActive: true,
      createdBy: 'user_admin_9999777',
      createdAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'Competition.json'), JSON.stringify(competitions, null, 2), 'utf-8');
  console.log('✔ Competition collection initialized.');

  // 4. Standings
  const standings = [
    {
      _id: 'standing_npfl_111',
      competition: 'comp_npfl_111',
      season: '2024/25',
      entries: [
        { position: 1, team: 'Remo Stars', played: 12, won: 8, drawn: 2, lost: 2, goalsFor: 18, goalsAgainst: 8, points: 26 },
        { position: 2, team: 'Rivers United', played: 12, won: 7, drawn: 3, lost: 2, goalsFor: 14, goalsAgainst: 6, points: 24 },
        { position: 3, team: 'Enyimba FC', played: 12, won: 6, drawn: 4, lost: 2, goalsFor: 16, goalsAgainst: 10, points: 22 },
        { position: 4, team: 'Kano Pillars', played: 12, won: 5, drawn: 3, lost: 4, goalsFor: 15, goalsAgainst: 13, points: 18 },
        { position: 5, team: 'Plateau United', played: 12, won: 5, drawn: 2, lost: 5, goalsFor: 12, goalsAgainst: 11, points: 17 }
      ],
      updatedBy: 'user_admin_9999777',
      updatedAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'Standing.json'), JSON.stringify(standings, null, 2), 'utf-8');
  console.log('✔ Standing collection initialized.');

  // 5. Matches
  const matches = [
    {
      _id: 'match_001',
      competition: 'comp_npfl_111',
      homeTeam: { name: 'Remo Stars', badge: '⚽', score: 1 },
      awayTeam: { name: 'Rivers United', badge: '🔥', score: 0 },
      status: 'live',
      matchDate: new Date().toISOString(),
      venue: 'Remo Stars Stadium, Shagamu',
      minute: 65,
      label: 'NPFL Derby Clash',
      isFeatured: true,
      createdBy: 'user_editor_8888666',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'match_002',
      competition: 'comp_npfl_111',
      homeTeam: { name: 'Enyimba FC', badge: '🐘', score: null },
      awayTeam: { name: 'Kano Pillars', badge: '⭐', score: null },
      status: 'scheduled',
      matchDate: new Date(Date.now() + 86400000).toISOString(),
      venue: 'Enyimba International Stadium, Aba',
      minute: 0,
      label: 'Super Sunday Rivalry',
      isFeatured: false,
      createdBy: 'user_editor_8888666',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'match_003',
      competition: 'comp_wcq_222',
      homeTeam: { name: 'Nigeria', badge: '🇳🇬', score: null },
      awayTeam: { name: 'South Africa', badge: '🇿🇦', score: null },
      status: 'scheduled',
      matchDate: new Date(Date.now() + 345600000).toISOString(),
      venue: 'Godswill Akpabio Stadium, Uyo',
      minute: 0,
      label: 'AFCON Rematch',
      isFeatured: false,
      createdBy: 'user_editor_8888666',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'match_004',
      competition: 'comp_npfl_111',
      homeTeam: { name: 'Enugu Rangers', badge: '🏹', score: 2 },
      awayTeam: { name: 'Shooting Stars', badge: '💫', score: 2 },
      status: 'fulltime',
      matchDate: new Date(Date.now() - 86400000).toISOString(),
      venue: 'Nnamdi Azikiwe Stadium, Enugu',
      minute: 90,
      label: 'Traditional Derby',
      isFeatured: false,
      createdBy: 'user_editor_8888666',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'match_005',
      competition: 'comp_wcq_222',
      homeTeam: { name: 'Benin', badge: '🇧🇯', score: null },
      awayTeam: { name: 'Nigeria', badge: '🇳🇬', score: null },
      status: 'scheduled',
      matchDate: new Date(Date.now() + 518400000).toISOString(),
      venue: "Stade de l'Amitié, Cotonou",
      minute: 0,
      label: 'World Cup Qualifier Row',
      isFeatured: false,
      createdBy: 'user_editor_8888666',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'Match.json'), JSON.stringify(matches, null, 2), 'utf-8');
  console.log('✔ Match collection initialized.');

  // 6. News Articles
  const news = [
    {
      _id: 'news_001',
      title: 'Victor Osimhen Returns to Training Ahead of Uyo World Cup Qualifiers',
      slug: 'victor-osimhen-returns-to-training-ahead-of-uyo-world-cup-qualifiers',
      category: 'super-eagles',
      summary: 'The reigning African Footballer of the Year has resumed full training sessions with the Super Eagles squad, boosting confidence ahead of the crunch fixture.',
      body: '### Super Eagles camp receives huge boost as Osimhen clears clinical fitness test.\n\nIn what will come as stellar news across Lagos and Abuja, Galatasaray star goalscorer Victor Osimhen has finally returned to full tactical team drill sessions at the Godswill Akpabio Stadium in Uyo today.\n\nOsimhen had sparked fitness alarms last week following a minor hamstring complaint, but head trainer confirming the marksman was 100% cleared to lead the transition line against South Africa.',
      image: 'https://images.unsplash.com/photo-1518063319789-7217e6706b04?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: 'user_editor_8888666',
      tags: ['Osimhen', 'Super Eagles', 'WCQ', 'Injury Update'],
      views: 142,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'news_002',
      title: 'NPFL Title Race Heats Up as Remo Stars Edge Rivers United in Shagamu El-Clasico',
      slug: 'npfl-title-race-heats-up-as-remo-stars-edge-rivers-united-in-shagamu-el-clasico',
      category: 'npfl',
      summary: 'Sodiq Ismail’s pinpoint second-half free kick was enough to push the Sky Blue Stars two points clear at the absolute zenith of the NPFL standing database logs.',
      body: '### Remo Stars take command of the NPFL landscape after a vintage Shagamu display.\n\nIt was a festive carnival in Shagamu as Remo Stars consolidated their top-of-the-table status. The Sky Blue Stars defeated traditional title rivals Rivers United by a single solitary goal in front of 12,000 electric fans.',
      image: 'https://images.unsplash.com/photo-1540747737956-378724044453?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: 'user_editor_8888666',
      tags: ['Remo Stars', 'Rivers United', 'NPFL', 'Sodiq Ismail'],
      views: 95,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: 'news_003',
      title: 'Transfer Gist: Enyimba Midfielder Star Linked with 1.5M Euro Belgian League Move',
      slug: 'transfer-gist-enyimba-midfielder-star-linked-with-1-5m-euro-belgian-league-move',
      category: 'transfer',
      summary: 'Sources close to Enyimba FC reveal Belgian First Division outfit Royal Antwerp are preparing a structured bid before the upcoming summer registration window.',
      body: '### Major European scouting alert inside the NPFL!\n\nEnyimba FC’s midfield maestro is currently the topic of prime conversation in Brussels. Scouts from Belgian giants Royal Antwerp have reportedly completed comprehensive analytical tracking on the 20-year-old talent.',
      image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800',
      isPublished: true,
      publishedAt: new Date().toISOString(),
      author: 'user_editor_8888666',
      tags: ['Enyimba', 'Antwerp', 'Transfer News', 'Kanu Nwankwo'],
      views: 231,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'News.json'), JSON.stringify(news, null, 2), 'utf-8');
  console.log('✔ News collection initialized.');

  // 7. Dynamic Log
  const logs = [
    {
      _id: 'log_seed_initial',
      user: 'user_admin_9999777',
      action: 'SEED_DATABASE',
      targetModel: 'User',
      targetId: 'user_admin_9999777',
      details: 'System db manually initialized via seed.js with authentic Elite Sport datasets.',
      ip: '127.0.0.1',
      createdAt: new Date().toISOString()
    }
  ];
  fs.writeFileSync(path.join(dataDir, 'ActivityLog.json'), JSON.stringify(logs, null, 2), 'utf-8');
  console.log('✔ ActivityLog collection initialized.\n');

  console.log('🎉 Manual database seeding completed perfectly! Flawless local disk fallback active.');
}

if (require.main === module) {
  seedData();
}
