#!/bin/bash
# for dev

if [ "$MARSCODE_DEV_MODE" ]; then
    chmod +x ./binary/ckg_server_darwin_arm64
    if [ "$MARSCODE_DEV_CKG_MANUAL" ]; then
        sleep 9999999
    else
        export AI_NATIVE_ENV=desktop
        export RUST_LOG=INFO
        export CLOUDIDE_TENANT_NAME=cn
        export ICUBE_MODULAR_DATA_DIR=$HOME/.icube
        export DB_PATH=$ICUBE_MODULAR_DATA_DIR/ai-chat/database.db
        export FILE_BASE_DIR=$ICUBE_MODULAR_DATA_DIR/ai-chat/snapshot

        ARCH=arm64 node ./rust-ai-ckg.mjs

        ./binary/ckg_server -port=${PORT0} -ide_version=${ICUBE_BUILD_VERSION} -version_code=2 -storage_path="$ICUBE_MODULAR_DATA_DIR/ckg_server" -local_embedding -embedding_storage_type=sqlite_vec -app_id=6eefa01c-1036-4c7e-9ca5-d891f63bfcd8 -limit_cpu=1 -source_product=native_ide
    fi
else
    if [ "$ICUBE_PRODUCT_TYPE" = "desktop" ]; then
        if [ "$TRAE_RESOLVE_TYPE" = "ssh" ]; then
            export AI_NATIVE_ENV=desktop_ssh
        else
            export AI_NATIVE_ENV=desktop
        fi
    elif [ "$CLOUDIDE_TENANT_NAME" = "bytedance" ]; then
        export AI_NATIVE_ENV=cloudide
    elif [ "$CLOUDIDE_PROJECT_SCENE" = "practice" ]; then
        export AI_NATIVE_ENV=practice
    elif [ "$CLOUDIDE_PROVIDER_REGION" = "cn" ]; then
        export AI_NATIVE_ENV=marscode_boe
    elif [ "$CLOUDIDE_PROVIDER_REGION" = "us" ]; then
        export AI_NATIVE_ENV=marscode_boei18n
    elif [ "$CLOUDIDE_PROVIDER_REGION" = "sg" ]; then
        export AI_NATIVE_ENV=marscode_boei18n
    else
        export AI_NATIVE_ENV=marscode_boe
    fi
    export DB_PATH=$ICUBE_MODULAR_DATA_DIR/ai-chat/database.db
    export FILE_BASE_DIR=$ICUBE_MODULAR_DATA_DIR/ai-chat/snapshot
    exec ./binary/ckg_server -port=${PORT0} -ide_version=${ICUBE_BUILD_VERSION} -version_code=2 -storage_path="$ICUBE_MODULAR_DATA_DIR/ckg_server" -local_embedding -embedding_storage_type=sqlite_vec -app_id=6eefa01c-1036-4c7e-9ca5-d891f63bfcd8 -limit_cpu=1 -source_product=native_ide
fi
