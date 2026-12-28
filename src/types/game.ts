export type GameMode = "PINPOINTING" | "CITY_COUNTRY" | "ANTHEM" | "CULTURE";

export type CameraControl = "NORMAL" | "NO_MOVE" | "NMPZ";

export type RoomStatus =
  | "WAITING"
  | "IN_PROGRESS"
  | "ROUND_SUMMARY"
  | "FINISHED";

export const GAME_MODES: readonly GameMode[] = [
  "PINPOINTING",
  "CITY_COUNTRY",
  "ANTHEM",
  "CULTURE",
];

export const CAMERA_CONTROLS: readonly CameraControl[] = [
  "NORMAL",
  "NO_MOVE",
  "NMPZ",
];

export interface MelodyNote {
  freq: number;
  dur: number;
}

export interface LocationQuestionItem {
  id: string;
  mapId?: string;
  lat: number;
  lng: number;
  heading?: number;
  pitch?: number;
  zoom?: number;
  country?: string;
  province: string;
  city: string;
  acceptedCities: string[];
  funFact?: string | null;
}

export interface AnthemQuestionItem {
  id?: string;
  title: string;
  province: string;
  region?: string;
  wikiTitle?: string;
  youtubeQuery?: string;
  youtubeVideoId?: string;
  lyricsHint?: string;
  melodyNotes?: MelodyNote[];
  acceptedAliases: string[];
  funFact?: string;
}

export interface CultureQuestionItem {
  id?: string;
  title: string;
  wikiTitle?: string;
  commonsSearch?: string;
  category?: string;
  province: string;
  region?: string;
  imageUrl?: string;
  clueText: string;
  extraClue?: string;
  acceptedAliases: string[];
  funFact?: string;
}

export type GameQuestion =
  | LocationQuestionItem
  | AnthemQuestionItem
  | CultureQuestionItem;

export function isLocationQuestion(
  question: GameQuestion | null | undefined
): question is LocationQuestionItem {
  return (
    Boolean(question) &&
    typeof (question as LocationQuestionItem).lat === "number" &&
    typeof (question as LocationQuestionItem).lng === "number"
  );
}

export function isAnthemQuestion(
  question: GameQuestion | null | undefined
): question is AnthemQuestionItem {
  return (
    Boolean(question) &&
    typeof (question as AnthemQuestionItem).title === "string" &&
    !("clueText" in (question as object))
  );
}

export function isCultureQuestion(
  question: GameQuestion | null | undefined
): question is CultureQuestionItem {
  return (
    Boolean(question) &&
    typeof (question as CultureQuestionItem).clueText === "string"
  );
}

export type AnswerMatchType = "CITY" | "PROVINCE" | "EXACT" | "WRONG";

export type PinpointSubmitMode = "LOCK" | "ALLOW_CHANGE";

export interface AutocompleteItem {
  label: string;
  value: string;
  type: "CITY" | "PROVINCE";
  province: string;
  city?: string;
}

export interface PlayerRoundRecord {
  round: number;
  score: number;
  guessTimeSec: number | null;
  distanceKm?: number | null;
  guessLat?: number | null;
  guessLng?: number | null;
  guessAnswer?: string | null;
  answerMatchType?: AnswerMatchType | null;
  answered: boolean;
}

export interface Player {
  id: string;
  nickname: string;
  score: number;
  lastRoundScore: number;
  hasGuessed: boolean;
  guessLat?: number | null;
  guessLng?: number | null;
  distanceKm?: number | null;
  guessTimeSec?: number | null;
  guessAnswer?: string | null;
  answerMatchType?: AnswerMatchType | null;
  wrongGuesses?: string[];
  maxLives?: number;
  roundHistory?: PlayerRoundRecord[];
  isLocal?: boolean;
}

export interface TimerTickPayload {
  round: number;
  timeLeft: number;
}

export interface RoomSettings {
  mapId: string;
  gameMode: GameMode;
  cameraControl: CameraControl;
  roundTimeSec: number;
  totalRounds: number;
  pinpointSubmitMode?: PinpointSubmitMode;
  scoreMode?: string;
  includeProvinceBonus?: boolean;
  hideCompass?: boolean;
  noDuplicateDrops?: boolean;
}

export interface RoomState {
  roomCode: string;
  hostId: string;
  status: RoomStatus;
  settings: RoomSettings;
  players: Player[];
  currentRound: number;
  timeLeft: number;
  roundEndsAt?: number | null;
  questions: GameQuestion[];
}

export interface OpenRoomSummary {
  roomCode: string;
  hostName: string;
  playerCount: number;
  gameMode: GameMode;
}

export interface LobbyOverview {
  onlinePlayers: number;
  openRooms: OpenRoomSummary[];
}

export interface JoinRoomPayload {
  roomCode: string;
  nickname: string;
  initialMode?: string;
  initialMapId?: string;
}

export interface CustomMapSummary {
  id: string;
  title: string;
  description: string;
  supportedMode: GameMode;
  authorName: string;
  isOfficial: boolean;
  maxDistanceKm: number;
  drops: number;
  createdAt?: string;
}

export interface AddLocalPlayerPayload {
  roomCode: string;
  nickname?: string;
}

export interface RemoveLocalPlayerPayload {
  roomCode: string;
  playerId: string;
}

export interface UpdateSettingsPayload {
  roomCode: string;
  newSettings: Partial<RoomSettings>;
}

export interface RoomActionPayload {
  roomCode: string;
}

export interface GuessPayload {
  lat?: number;
  lng?: number;
  answer?: string;
}

export interface SubmitGuessPayload {
  roomCode: string;
  payload: GuessPayload;
}

export interface RoomErrorPayload {
  message: string;
}
