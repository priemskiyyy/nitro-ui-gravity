//! A view thrown from one phone to another, and the bytes it crosses between them as.
//!
//! Both phones show the same views in the same order, so a throw names a view by its place in the fall. Where and how
//! fast it went out is in centimetres and radians, which mean the same on any screen, so a view keeps its real speed
//! from a phone with small points to one with large ones.

/// How many bytes a throw takes.
pub const THROW_SIZE: usize = 32;

/// The first bytes of every throw: what it is, and which layout follows. Anything else is ignored.
const MAGIC: [u8; 4] = *b"GTH1";

/// A view leaving one phone's screen through its open edge, for the other phone to catch.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Throw {
    /// The view, by its place among the fall's views.
    pub index: u32,
    /// How many views the fall has, so a phone showing a different screen ignores the throw.
    pub count: u32,
    /// How high the view's centre was above the floor, in centimetres.
    pub height: f32,
    /// How fast it was going out through the edge, in centimetres per second.
    pub outward: f32,
    /// How fast it was falling, in centimetres per second: below 0 while it rose.
    pub falling: f32,
    /// How far it had turned, in radians, clockwise.
    pub angle: f32,
    /// How fast it was turning, in radians per second, clockwise.
    pub spin: f32,
}

impl Throw {
    /// The throw as bytes: [`MAGIC`], then each field in order, four bytes each, little-endian.
    #[must_use]
    pub fn to_bytes(self) -> [u8; THROW_SIZE] {
        let words = [
            MAGIC,
            self.index.to_le_bytes(),
            self.count.to_le_bytes(),
            self.height.to_le_bytes(),
            self.outward.to_le_bytes(),
            self.falling.to_le_bytes(),
            self.angle.to_le_bytes(),
            self.spin.to_le_bytes(),
        ];
        let mut bytes = [0; THROW_SIZE];
        for (chunk, word) in bytes.chunks_exact_mut(4).zip(words) {
            chunk.copy_from_slice(&word);
        }
        bytes
    }

    /// The throw in `bytes`, or `None` if they aren't one: they don't start with [`MAGIC`], or a number isn't finite.
    #[must_use]
    pub fn from_bytes(bytes: &[u8; THROW_SIZE]) -> Option<Self> {
        if word(bytes, 0) != MAGIC {
            return None;
        }
        let float = |index| f32::from_le_bytes(word(bytes, index));
        let throw = Self {
            index: u32::from_le_bytes(word(bytes, 1)),
            count: u32::from_le_bytes(word(bytes, 2)),
            height: float(3),
            outward: float(4),
            falling: float(5),
            angle: float(6),
            spin: float(7),
        };
        let numbers = [throw.height, throw.outward, throw.falling, throw.angle, throw.spin];
        numbers.iter().all(|number| number.is_finite()).then_some(throw)
    }
}

/// The four bytes of the word at `index`.
fn word(bytes: &[u8; THROW_SIZE], index: usize) -> [u8; 4] {
    let start = index * 4;
    [bytes[start], bytes[start + 1], bytes[start + 2], bytes[start + 3]]
}
