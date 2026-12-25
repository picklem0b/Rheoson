# Rules applied only to the CI debug-shrink build (shrinkDebug=true).
# AGP 9 rejects proguard-android.txt, and R8 9.4's optimizer hit an internal
# type error on AudioTagWriter in debug builds, so shrinking runs without
# the optimizing passes there. Unused classes/resources are still removed.
-dontoptimize
