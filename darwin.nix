# nix-darwin: the Mac itself. Command-line tools and terminal dotfiles come
# from home.nix, which Linux shares.
{ lib, pkgs, ... }:

let
  user = "sindre.sivertsen";

  lists = import ./packages {
    inherit lib;
    platform = pkgs.stdenv.hostPlatform;
  };

  # nikitabobko/tap/aerospace comes from the tap nikitabobko/tap.
  taps = lib.unique (
    map (name: lib.concatStringsSep "/" (lib.take 2 (lib.splitString "/" name))) (
      builtins.filter (lib.hasInfix "/") (lists.brews ++ lists.casks)
    )
  );
in
{
  nixpkgs.hostPlatform = "aarch64-darwin";
  nixpkgs.config.allowUnfree = true;

  nix.settings.experimental-features = [
    "nix-command"
    "flakes"
  ];

  system.primaryUser = user;
  system.stateVersion = 7;

  users.users.${user}.home = "/Users/${user}";

  # nix-darwin writes /etc/zshrc. ~/.zsh runs compinit and sets the pure
  # prompt itself, and the stock macOS file did not share history.
  programs.zsh = {
    enableGlobalCompInit = false;
    promptInit = "";
    interactiveShellInit = "unsetopt SHARE_HISTORY HIST_IGNORE_DUPS";
  };

  # nix-darwin's /etc/zprofile skips macOS's path_helper, which is what put
  # Homebrew on PATH. Keep it after Apple's paths, as before.
  environment.systemPath = lib.mkAfter [ "/opt/homebrew/bin" ];

  home-manager = {
    useGlobalPkgs = true;
    useUserPackages = true;
    # Files Home Manager finds in its way, such as old stow links, are kept
    # with this suffix.
    backupFileExtension = "pre-dotfiles";
    users.${user} = import ./home.nix;
  };

  # Homebrew itself is installed by the README bootstrap. The formulae and
  # casks are listed in packages/brews.txt and packages/casks.txt.
  # cleanup = "none" leaves anything else installed; `pkg sync` asks about it.
  homebrew = {
    enable = true;
    onActivation.cleanup = "none";
    taps = map (name: {
      inherit name;
      trusted = true;
    }) taps;
    brews = lists.brews;
    casks = lists.casks;
  };

  # A launchd agent keeps Sketchybar running and restarts it if it dies or a
  # switch replaces it. AeroSpace's after-startup-command only starts it once.
  # It reads ~/.config/sketchybar/sketchybarrc.
  services.sketchybar.enable = true;

  # ctrl-cmd and drag anywhere in a window moves it. AeroSpace has nothing
  # like the alt-drag yabai had. Apps pick it up when they start.
  system.defaults.NSGlobalDomain.NSWindowShouldDragOnGesture = true;

  # iTerm2 loads its settings from the repo (SETUP.md step 6).
  system.defaults.CustomUserPreferences."com.googlecode.iterm2" = {
    PrefsCustomFolder = "/Users/${user}/dotfiles/macos/iterm2";
    LoadPrefsFromCustomFolder = true;
  };

  # CleanShot stays on 4.8.11. Homebrew only has the latest version, so the
  # app was installed from the 4.8.11 DMG and Homebrew holds it with
  # `brew pin --cask cleanshot`, which lives in Homebrew, not in this repo.
  # On a new Mac, replace the app with
  # https://updates.getcleanshot.com/v3/CleanShot-X-4.8.11.dmg and pin it.
  # These turn off the app's own updater.
  system.defaults.CustomUserPreferences."pl.maketheweb.cleanshotx" = {
    SUEnableAutomaticChecks = false;
    SUAutomaticallyUpdate = false;
  };
}
