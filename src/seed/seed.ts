import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { Collection } from '../collections/entities/collection.entity';
import { Bid } from '../bids/entities/bid.entity';
import { CollectionStatus } from '../collections/entities/collection-status.enum';
import { BidStatus } from '../bids/entities/bid-status.enum';
import dataSource from '../config/typeorm.config';

// Disable synchronize so DataSource.initialize() does not run parallel schema queries
// (avoids pg deprecation: "Calling client.query() when the client is already executing a query")
const ds = new DataSource({ ...dataSource.options, synchronize: false } as any);

// Anime & comic character names
const NAMES = [
  'Goku',
  'Naruto Uzumaki',
  'Spider-Man',
  'Batman',
  'Light Yagami',
  'Edward Elric',
  'Wonder Woman',
  'Luffy',
  'Vegeta',
  'Deadpool',
];

const COLLECTIONS: { name: string; imageUrl: string }[] = [
  {
    name: 'Charizard Holo 1st Edition',
    imageUrl: 'https://images.pokemontcg.io/base1/4_hires.png',
  },
  {
    name: 'Pikachu Illustrator Card',
    imageUrl: 'https://images.pokemontcg.io/basep/27_hires.png',
  },
  {
    name: 'Mewtwo EX Full Art',
    imageUrl: 'https://img.game8.co/4006310/fba1500128ca575a4a98cfbd1c54c694.png/show',
  },
  {
    name: 'Lugia Legend Card Set',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8OBf6sItq7bDSm8UNRmpngEDYOotPHug7qg&s',
  },
  {
    name: 'Umbreon Gold Star Card',
    imageUrl: 'https://storage.googleapis.com/images.pricecharting.com/18a487e2ef2a60bb7342532094af9d7656a6a2d1797bc10b848b37a64e6a5eb3/1600.jpg',
  },
  {
    name: 'Blue-Eyes White Dragon LOB',
    imageUrl: 'https://images.ygoprodeck.com/images/cards/89631139.jpg',
  },
  {
    name: 'Dark Magician 1st Edition',
    imageUrl: 'https://images.ygoprodeck.com/images/cards/46986414.jpg',
  },
  {
    name: 'Red-Eyes Black Dragon',
    imageUrl: 'https://images.ygoprodeck.com/images/cards/74677422.jpg',
  },
  {
    name: 'Slifer the Sky Dragon',
    imageUrl: 'https://images.ygoprodeck.com/images/cards/10000020.jpg',
  },
  {
    name: 'Exodia Set LOB 1st Edition',
    imageUrl: 'https://images.ygoprodeck.com/images/cards/33396948.jpg',
  },
  {
    name: 'Legend of Zelda NES Cartridge',
    imageUrl: 'https://m.media-amazon.com/images/I/81sqBc3LZrL._AC_UF1000,1000_QL80_.jpg',
  },
  {
    name: 'Super Mario 64 Cartridge',
    imageUrl: 'https://lh6.googleusercontent.com/proxy/NIJYbTQCYVGDaxlehfDAhzmYGCeoavSr4p4UrMaV3zBbmtcVdMmc7cRXMyfKkipTBBkihqBPXzQ1JMJnpiLu7cYuAClSnzVzd059i21tnKZ-QlZ5aUjLtaEN29rsTIpL1ZZ1BkUk7MFYpKRSZA',
  },
  {
    name: 'Chrono Trigger SNES CIB',
    imageUrl: 'https://preview.redd.it/found-cib-chrono-trigger-locally-cheaper-than-ebay-prices-v0-859ific742ub1.jpg?width=1080&crop=smart&auto=webp&s=176f75772c358db1dabb819843ad4ed13f6d4485',
  },
  {
    name: 'EarthBound Cartridge',
    imageUrl: 'https://http2.mlstatic.com/D_NQ_NP_2X_962285-CBT103073646295_122025-T.webp',
  },
  {
    name: 'Final Fantasy VII Black Label',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/en/c/c2/Final_Fantasy_VII_Box_Art.jpg',
  },
  {
    name: 'Spider-Man #1 Comic CGC 9.8',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/en/5/54/AmazingSpider-Man1.jpg',
  },
  {
    name: 'Batman The Dark Knight Returns',
    imageUrl: 'https://images.cdn1.buscalibre.com/fit-in/360x360/67/6d/676d0523ac7cbf06e9b38d18c25b2ca4.jpg',
  },
  {
    name: 'X-Men #1 First Print',
    imageUrl: 'https://cdn.marvel.com/u/prod/marvel/i/mg/c/f0/589ddfc222e9c/clean.jpg',
  },
  {
    name: 'Watchmen Graphic Novel Signed',
    imageUrl: 'https://i.ebayimg.com/images/g/u60AAOSwy2ZmX1eD/s-l400.jpg',
  },
  {
    name: 'Sandman Omnibus Vol 1',
    imageUrl: 'https://images.cdn1.buscalibre.com/fit-in/360x360/be/37/be37c1d2b39bec27a74b0b9574a2f641.jpg'
  },
  {
    name: 'Goku SH Figuarts Figure',
    imageUrl: 'https://m.media-amazon.com/images/I/71MYx-HML9L._AC_SL1100_.jpg'
  },
  {
    name: 'Iron Man Hot Toys Figure',
    imageUrl: 'https://m.media-amazon.com/images/I/61rqEqopp1L._AC_SL1000_.jpg',
  },
  {
    name: 'Eren Yeager Nendoroid',
    imageUrl: 'https://http2.mlstatic.com/D_NQ_NP_998462-MLA105981327824_022026-O.webp',
  },
  {
    name: 'Captain America Shield Replica',
    imageUrl: 'https://marvelofficial.com/wp-content/uploads/2020/04/B986AAA5-F257-4821-BA16-3CD931E57E4A.jpeg',
  },
  {
    name: 'Sailor Moon Crystal Figure',
    imageUrl: 'https://http2.mlstatic.com/D_NQ_NP_2X_721421-MLA53144787983_012023-F.webp',
  },
  {
    name: 'Hulkbuster LEGO Set',
    imageUrl: 'https://i.pinimg.com/736x/bb/f1/c1/bbf1c125b75e30bf303c706bb51c14f4.jpg'
  },
  {
    name: 'Lelouch vi Britannia Figure',
    imageUrl: 'https://images.bigbadtoystore.com/images/p/full/2023/10/9181b184-de19-4422-9297-04b473072c33.jpg'
  },
  {
    name: 'Black Widow S.H.Figuarts',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQGo3lCvSPjERjTjUi-Bmb2xNJ28fYfUrvAA&s',
  },
  {
    name: 'Attack on Titan Levi Figure',
    imageUrl: 'https://acdn-us.mitiendanube.com/stores/005/816/141/products/1000704140-2cabfae55858e5f86917578919119622-1024-1024.webp',
  },
  {
    name: 'Thor Stormbreaker Replica',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNi33Tz8a8gBCh4Gsxwu4pdA22O6AUY0u-yg&s',
  },
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length - 1)];
}

function randomFutureDate(daysFromNow: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + randomInt(1, daysFromNow));
  d.setHours(23, 59, 59, 999);
  return d;
}

async function runSeed() {
  await ds.initialize();

  const qr = ds.createQueryRunner();
  await qr.connect();
  await qr.startTransaction();

  const userRepo = qr.manager.getRepository(User);
  const collectionRepo = qr.manager.getRepository(Collection);
  const bidRepo = qr.manager.getRepository(Bid);

  try {
    console.log('Clearing existing data (bids → collections → users)...');
    await bidRepo.createQueryBuilder('bid', qr).delete().execute();
    await collectionRepo.createQueryBuilder('collection', qr).delete().execute();
    await userRepo.createQueryBuilder('user', qr).delete().execute();

    console.log('Seeding users...');
    const users: User[] = [];
    for (let i = 0; i < 10; i++) {
      const name = NAMES[i];
      const user = userRepo.create({
        id: randomUUID(),
        name,
        email: `user${i + 1}@example.com`,
        passwordHash: await bcrypt.hash('Password123!', 10),
        avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&size=128`,
      });
      users.push(await userRepo.save(user));
    }

    console.log('Seeding collections (each owned by a random user)...');
    const collections: Collection[] = [];
    for (let i = 0; i < 100; i++) {
      const item = randomElement(COLLECTIONS);
      const startingPrice = Number((Math.random() * 900 + 100).toFixed(2));
      const owner = randomElement(users);
      const col = collectionRepo.create({
        id: randomUUID(),
        userId: owner.id,
        name: `${item.name} #${i + 1}`,
        description: `Rare geek collectible: ${item.name}. Mint condition, authentic.`,
        imageUrl: item.imageUrl,
        quantity: randomInt(1, 10),
        startingPrice: String(startingPrice),
        currentHighestBid: null,
        status: CollectionStatus.ACTIVE,
        endsAt: randomFutureDate(30),
      });
      collections.push(await collectionRepo.save(col));
    }

    console.log('Seeding bids (10 per collection, increasing prices; only latest is PENDING)...');
    for (const collection of collections) {
      const startPrice = parseFloat(collection.startingPrice);
      let currentPrice = startPrice;
      const bidderIndices = new Set<number>();
      for (let b = 0; b < 10; b++) {
        let bidderIdx = randomInt(0, users.length - 1);
        while (bidderIndices.has(bidderIdx)) {
          bidderIdx = randomInt(0, users.length - 1);
        }
        bidderIndices.add(bidderIdx);
        const increment = Number((Math.random() * 20 + 5).toFixed(2));
        currentPrice = Number((currentPrice + increment).toFixed(2));
        const isLastBid = b === 9;
        const bid = bidRepo.create({
          id: randomUUID(),
          collectionId: collection.id,
          userId: users[bidderIdx].id,
          price: String(currentPrice),
          status: isLastBid ? BidStatus.PENDING : BidStatus.REJECTED,
        });
        await bidRepo.save(bid);
      }
      await collectionRepo.update(
        { id: collection.id },
        { currentHighestBid: String(currentPrice) },
      );
    }

    await qr.commitTransaction();
    console.log('Seed completed: 10 users, 100 collections, 10 bids per collection (only latest bid PENDING per collection).');
  } catch (err) {
    await qr.rollbackTransaction();
    throw err;
  } finally {
    await qr.release();
  }

  await ds.destroy();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
