# Library asset recovery manifest

**Purpose:** record project artwork found in the user's Library during the cross-repository audit. This is an inventory, not a runtime asset registry. Existing tracked originals and their optimized WebP counterparts must not be duplicated or replaced without visual/hash verification.

## Already tracked in this repository

The main casino repository already contains the core lounge branding, lounge backgrounds, VIP badges, icon grids, Keno base art, Bio Hazard/Christmas Heist/Couch Lock/Snowball Blitz art, Nyxara, Velvet Haze, and optimized WebP derivatives. Several Library names differ only by punctuation or suffixes from the tracked filenames (for example, colon-to-underscore normalization). Same-size files are candidates for exact matches, not proof of byte identity.

## Library-only artwork awaiting binary transfer

These files were found in the user's Library but are not present under the corresponding names in the casino repository tree. They are retained in the Library and should be copied into `assets/reference/` only after a visual and duplicate review:

### Midnight Blackjack references
- `Midnight Blackjack Casino Asset Sheet.png` (3,716,236 bytes)
- `Midnight Blackjack: Emerald Lounge Collection.png` (3,589,187 bytes)
- `Midnight Blackjack Casino Asset Board.png` (3,565,099 bytes)
- `MJJ Midnight Lounge Blackjack Collage.png` (2,912,067 bytes)

### Keno references
- `Midnight Lounge Keno Game Interface.png` (2,351,349 bytes)
- `Midnight Lounge Keno Game Board.png` (2,319,509 bytes)
- `Myitchell’s Emerald Keno Lounge.png` (2,495,816 bytes)
- `Luxury Keno Lounge Board.png` (2,494,684 bytes; same size as tracked `Keno.png`, so verify before adding)

### Couch Lock references
- `Couch Lock Neon Casino Lounge.png` (3,703,144 bytes)
- `Neon Couch Lock Slot Machine Art.png` (2,766,990 bytes)
- `Neon Couch Lock Casino Slot Machine.png` (2,933,896 bytes)
- `Couch Lock Cannabis Lounge.png` (2,804,406 bytes)

### Bio Hazard symbol/reference art
- `Neon Biohazard Icon Collection.png` (2,933,057 bytes)
- `Neon Biohazard Icon Arsenal.png` (2,229,022 bytes)
- `Toxic Mad Scientist WILD Emblem.png` (3,461,697 bytes)
- `Mad Scientist with Glowing Elixir.png` (2,608,889 bytes)
- `Emerald Crown Vault of Gold.png` (2,608,340 bytes)
- `Toxic Neon Radioactive Barrel.png` (1,800,707 bytes)
- `Radioactive Slime Barrel Icon.png` (1,799,085 bytes)
- `Neon Toxic Waste Barrel.png` (1,796,541 bytes)
- `Toxic Neon Waste Barrel.png` (1,684,167 bytes)
- `Neon Toxic Sci-Fi Icon Grid.png` (2,947,026 bytes)

### Other slot references
- `Solo’s Stash: Emerald Vault.png` (2,829,756 bytes)
- `Neon Christmas Heist Slot Machine.png` (3,578,207 bytes; distinct-size version from tracked `(1)` variant)
- `Neon Christmas Heist Symbol Set.png` (2,879,429 bytes)
- `Neon Christmas Heist Slot Icons.png` (2,957,501 bytes)
- `Luxe Vaults: Green, Gold, and Frost.png` (3,081,405 bytes)
- `Winter Vault Treasures.png` (2,556,667 bytes)
- `Velvet Haze Casino Lounge.png` (2,380,973 bytes; same size as tracked `Velvet haze.png`, verify hash before adding)

### General lounge/stream assets
- `Neon Cosmic Gamer Avatar.png` (3,094,354 bytes)
- `Neon Cosmic Streamer Avatar.png` (3,294,975 bytes)
- `Neon Galaxy Gamer Avatar.png` (3,021,714 bytes)
- `Luxury Cannabis Icons Collection.png` (3,021,624 bytes)
- `Neon Cannabis Icon Collection.png` (2,089,410 bytes)

## Not casino assets

- `Neon Sunset at Juice Joint City.png` is an unassigned historical city reference. Its filename uses an older, unapproved label; the image's correct project owner has not been established. Do not place it in Vista Rush, the family game, or the browser-city repository until the owner confirms the destination.
- `My Little Legend: Family Forever*.png` appears to be family/personal artwork, not an approved game asset; do not move into a repository without project confirmation.
- `v16.html` is titled “PAE2 NEXUS // Floor Command Deck” and is not part of this casino codebase.
- `floorwatch_v1.28.0_upper_mezz.user.js`, `captain_v2.49.0_latest.py`, and the SEV celebration badge are work/personal files, not casino project files.

## Transfer constraint

The Library retains the original binary images. The connected GitHub file-write workflow used for this recovery accepts UTF-8 text and Git blobs, but the current session does not provide a direct binary-to-Git upload path. No low-quality thumbnails or lossy substitutes were committed in place of the originals. The text source records and manifests are committed separately; binary assets remain preserved in the Library pending a proper binary upload path.
