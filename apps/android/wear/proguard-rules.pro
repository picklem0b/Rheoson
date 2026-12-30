# Wear OS rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keepclassmembers class * {
    @kotlinx.serialization.Serializable <fields>;
}
-keep class com.rheoson.core.sync.** { *; }
-keep class com.rheoson.wear.** { *; }

# Keep Wearable Listener Services
-keep class * extends com.google.android.gms.wearable.WearableListenerService { <init>(...); }

# Keep Media3 Session Service
-keep class * extends androidx.media3.session.MediaSessionService { <init>(...); }

# Keep Wear Tiles & Complications
-keep class * extends androidx.wear.tiles.TileService { <init>(...); }
-keep class * extends androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService { <init>(...); }
