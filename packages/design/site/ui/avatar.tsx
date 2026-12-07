/**
 * Avatar built on the ui-sdk Avatar: the root, the image, and the fallback that shows until the image loads.
 * It is the one place the site imports the ui-sdk Avatar. A failed image keeps the fallback, so a part needs no error handler.
 * Use it when: a picture of a team or a player can fail to load and needs a default in its place.
 * Do not use it when: the picture is art that never fails, such as a logo. Use a plain image.
 */
"use client";

import * as React from "react";
import {
  Avatar as SdkAvatar,
  AvatarFallback as SdkAvatarFallback,
  AvatarImage as SdkAvatarImage,
} from "@ui-sdk/react/avatar";

// Each part passes its props through, so aria-*, data-agent-*, render, and ref reach the ui-sdk part. A part sets its own look.
function Avatar(props: React.ComponentProps<typeof SdkAvatar>) {
  return <SdkAvatar {...props} />;
}

function AvatarImage(props: React.ComponentProps<typeof SdkAvatarImage>) {
  return <SdkAvatarImage {...props} />;
}

function AvatarFallback(props: React.ComponentProps<typeof SdkAvatarFallback>) {
  return <SdkAvatarFallback {...props} />;
}

export { Avatar, AvatarFallback, AvatarImage };
