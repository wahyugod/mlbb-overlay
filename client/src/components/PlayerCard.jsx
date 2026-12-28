import PlayerAvatar from './PlayerAvatar';
import RankBadge from './RankBadge';
import ConnectionStatus from './ConnectionStatus';

const HEADER_ALIGN = {
  between: 'justify-between',
  center: 'justify-center',
  left: 'justify-start',
  right: 'justify-end',
};

function formatUpdatedAt(isoString) {
  if (!isoString) {
    return 'Not synced';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Not synced';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function PlayerCard({
  profile,
  settings = {},
  connectionStatus = 'connected',
  isOverlay = false,
}) {
  const {
    theme = 'gradient',
    layout = 'compact',
    showAvatar = false,
    showUsername = false,
    showLevel = false,
    showUserId = false,
    showCurrentRank = true,
    showHighestRank = false,
    showUpdatedAt = false,
    showConnectionStatus = false,
    contentScale = 200,
    cardPadding = 34,
    elementGap = 22,
    contentAlign = 'between',
    showCard = true,
    bgColor = '#051b16',
    bgColorSecondary = '#064e3b',
    borderColor = 'none',
    customText = 'W=10 L=100',
    customTextFont = 'Rajdhani',
    customTextColor = '#fbbf24',
    customTextSize = 70,
    customTextPosition = 'bottom-left',
  } = settings;

  const trimmedCustomText = String(customText || '').trim();
  const customTextProps = trimmedCustomText
    ? {
        text: trimmedCustomText,
        font: customTextFont,
        color: customTextColor,
        size: customTextSize,
        position: customTextPosition,
      }
    : null;

  const player = profile?.player || {};
  const rank = profile?.rank || {};

  const scale = Math.max(0.7, Math.min(2.2, (Number(contentScale) || 135) / 100));
  const paddingPx = Math.max(8, Math.min(64, Number(cardPadding) || 28));
  const gapPx = Math.max(8, Math.min(48, Number(elementGap) || 20));
  const alignClass = HEADER_ALIGN[contentAlign] || HEADER_ALIGN.between;

  const hasLevel = showLevel && player.level !== null && player.level !== undefined;
  const showHeader = showAvatar || showUsername || hasLevel || showUserId;
  const showRanks = showCurrentRank || showHighestRank;
  const showFooter = showUpdatedAt || showConnectionStatus;
  const bothRanksVisible = showCurrentRank && showHighestRank;

  const isWideRow = isOverlay && layout === 'wide' && showHeader && showRanks;
  const isStacked = layout === 'stacked';

  const avatarPx = Math.round(68 * scale);
  const nameSizePx = Math.round(36 * scale);
  const metaSizePx = Math.round(18 * scale);
  const footerSizePx = Math.round(18 * scale);

  const rankGridClass = bothRanksVisible
    ? isStacked
      ? 'grid-cols-1'
      : 'grid-cols-2'
    : 'grid-cols-1';

  return (
    <div
      className={`${
        isOverlay
          ? 'w-full h-full flex flex-col justify-between overflow-hidden'
          : 'w-full max-w-[540px]'
      } bg-transparent border-0 text-slate-100 select-none`}
      style={isOverlay ? { gap: `${Math.round(gapPx * 0.75)}px` } : undefined}
    >
      <div
        className={
          isWideRow
            ? 'flex-1 flex items-center min-h-0'
            : 'flex-1 flex flex-col justify-between min-h-0'
        }
        style={isOverlay ? { gap: `${gapPx}px` } : undefined}
      >
        {/* Header: Avatar, Nickname, Level, User ID */}
        {showHeader && (
          <div
            className={`flex items-center ${alignClass} drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] ${
              isWideRow ? 'shrink-0 pr-5' : ''
            }`}
          >
            <div
              className="flex items-center min-w-0"
              style={isOverlay ? { gap: `${gapPx}px` } : { gap: '10px' }}
            >
              {showAvatar && (
                <PlayerAvatar
                  src={player.avatar}
                  name={player.name}
                  size={isOverlay ? 'overlay' : 'sm'}
                  pixelSize={isOverlay ? avatarPx : null}
                />
              )}
              {(showUsername || hasLevel || showUserId) && (
                <div className="min-w-0">
                  {(showUsername || hasLevel) && (
                    <div
                      className="flex items-center min-w-0"
                      style={isOverlay ? { gap: `${Math.round(12 * scale)}px` } : { gap: '8px' }}
                    >
                      {showUsername && (
                        <h2
                          className={`font-display font-bold leading-none text-white truncate ${
                            isOverlay ? '' : 'text-lg'
                          }`}
                          style={isOverlay ? { fontSize: `${nameSizePx}px` } : undefined}
                        >
                          {player.name || 'Unknown Player'}
                        </h2>
                      )}
                      {hasLevel && (
                        <span
                          className={`shrink-0 font-semibold bg-slate-800/90 border border-slate-700/80 text-sky-300 leading-none ${
                            isOverlay ? 'rounded-lg' : 'text-[11px] px-1.5 py-0.5 rounded'
                          }`}
                          style={
                            isOverlay
                              ? {
                                  fontSize: `${metaSizePx}px`,
                                  padding: `${Math.round(5 * scale)}px ${Math.round(10 * scale)}px`,
                                }
                              : undefined
                          }
                        >
                          Lv.{player.level}
                        </span>
                      )}
                    </div>
                  )}
                  {showUserId && (
                    <p
                      className={`text-slate-300 leading-tight truncate ${
                        isOverlay ? '' : 'text-[11px] mt-0.5'
                      }`}
                      style={
                        isOverlay
                          ? { fontSize: `${metaSizePx}px`, marginTop: `${Math.round(6 * scale)}px` }
                          : undefined
                      }
                    >
                      ID: {player.userId || '-'} ({player.serverId || '-'})
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Rank Information: Single Card per Rank (no outer blue wrapper card) */}
        {showRanks && (
          <div
            className={`grid w-full min-h-0 ${
              isOverlay ? 'flex-1 items-stretch' : 'gap-2 py-2'
            } ${rankGridClass}`}
            style={isOverlay ? { gap: `${gapPx}px` } : undefined}
          >
            {showCurrentRank && (
              <RankBadge
                label="Current Rank"
                rank={rank.current}
                emphasized
                isOverlay={isOverlay}
                scale={scale}
                align={contentAlign}
                gap={gapPx}
                padding={paddingPx}
                showCard={showCard}
                theme={theme}
                bgColor={bgColor}
                bgColorSecondary={bgColorSecondary}
                borderColor={borderColor}
                customTextConfig={customTextProps}
              />
            )}
            {showHighestRank && (
              <RankBadge
                label="Highest Rank"
                rank={rank.highest}
                isOverlay={isOverlay}
                scale={scale}
                align={contentAlign}
                gap={gapPx}
                padding={paddingPx}
                showCard={showCard}
                theme={theme}
                bgColor={bgColor}
                bgColorSecondary={bgColorSecondary}
                borderColor={borderColor}
                customTextConfig={!showCurrentRank ? customTextProps : null}
              />
            )}
          </div>
        )}
      </div>

      {/* Footer: Last Updated & Connection Status */}
      {showFooter && (
        <div
          className={`flex items-center justify-between gap-2 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
            isOverlay ? 'px-2' : 'text-[11px] pt-1'
          } text-slate-300`}
          style={isOverlay ? { fontSize: `${footerSizePx}px` } : undefined}
        >
          <div>
            {showUpdatedAt && <span>Updated: {formatUpdatedAt(profile?.updatedAt)}</span>}
          </div>
          <div>
            {showConnectionStatus && (
              <ConnectionStatus
                status={connectionStatus}
                compact
                isOverlay={isOverlay}
                scale={scale}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default PlayerCard;
