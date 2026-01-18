"use client";

import { useState } from "react";

interface CardImageProps {
  cardId: string;
  cardName: string;
  network: string;
  size: "thumbnail" | "large";
}

const NETWORK_GRADIENTS: Record<string, string> = {
  visa: "linear-gradient(135deg, #1a1f71 0%, #2b4acb 100%)",
  mastercard: "linear-gradient(135deg, #eb001b 0%, #f79e1b 100%)",
  amex: "linear-gradient(135deg, #006fcf 0%, #00a1e0 100%)",
};

const NETWORK_LABELS: Record<string, string> = {
  visa: "VISA",
  mastercard: "Mastercard",
  amex: "AMEX",
};

const SIZES = {
  thumbnail: { width: 160, height: 100 },
  large: { width: 320, height: 200 },
};

export function CardImage({ cardId, cardName, network, size }: CardImageProps) {
  const [imageError, setImageError] = useState(false);
  const { width, height } = SIZES[size];
  const imagePath = `/cards/${cardId}.png`;

  if (imageError) {
    return (
      <CardPlaceholder
        cardName={cardName}
        network={network}
        width={width}
        height={height}
      />
    );
  }

  return (
    <div
      className="card-image-container"
      style={{
        width,
        height,
        borderRadius: 8,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imagePath}
        alt={`${cardName} credit card`}
        width={width}
        height={height}
        onError={() => setImageError(true)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
    </div>
  );
}

interface CardPlaceholderProps {
  cardName: string;
  network: string;
  width: number;
  height: number;
}

function CardPlaceholder({
  cardName,
  network,
  width,
  height,
}: CardPlaceholderProps) {
  const gradient = NETWORK_GRADIENTS[network] || NETWORK_GRADIENTS.visa;
  const networkLabel = NETWORK_LABELS[network] || network.toUpperCase();
  const isLarge = width > 200;

  return (
    <div
      className="card-placeholder"
      style={{
        width,
        height,
        background: gradient,
        borderRadius: 8,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: isLarge ? 16 : 8,
        boxSizing: "border-box",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          color: "rgba(255, 255, 255, 0.95)",
          fontSize: isLarge ? 16 : 11,
          fontWeight: 600,
          textAlign: "center",
          lineHeight: 1.2,
          maxWidth: "90%",
          overflow: "hidden",
          textOverflow: "ellipsis",
          display: "-webkit-box",
          WebkitLineClamp: isLarge ? 3 : 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {cardName}
      </span>
      <span
        style={{
          color: "rgba(255, 255, 255, 0.7)",
          fontSize: isLarge ? 12 : 9,
          fontWeight: 500,
          marginTop: isLarge ? 8 : 4,
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        {networkLabel}
      </span>
    </div>
  );
}
